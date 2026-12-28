"""Check a real production provider handoff and rejected sign-in without sending customer data."""
import importlib.util
from pathlib import Path
import sys
import re
import subprocess
from xml.etree import ElementTree
import time
from uuid import uuid4

spec = importlib.util.spec_from_file_location('screen', Path(__file__).with_name('capture-android.py'))
screen = importlib.util.module_from_spec(spec)
spec.loader.exec_module(screen)


# The app gives a request 60 seconds, because an idle server has to start first.
ANSWER = 75


def tap(node):
    x1,y1,x2,y2 = screen.rect(node.attrib['bounds'])
    screen.adb('shell', 'input', 'tap', str((x1+x2)//2), str((y1+y2)//2))


def swipe_content(doc):
    display = max((n for n in doc.iter('node') if n.get('package') == screen.PACKAGE),
                  key=lambda n: screen.area(n.attrib['bounds']), default=None)
    if display is not None:
        x1, y1, x2, y2 = screen.rect(display.attrib['bounds'])
        x = str((x1 + x2) // 2)
        # A slow drag. A quick one keeps gliding and can pass a whole screen unread.
        screen.adb('shell', 'input', 'swipe', x, str(y1 + 3*(y2-y1)//4),
                   x, str(y1 + (y2-y1)//3), '1200')


def visible_status():
    # Include public status text only. Inputs can hold credentials.
    try:
        return [node.get('text') for node in screen.tree().iter('node')
                if node.get('package') == screen.PACKAGE
                and node.get('class') == 'android.widget.TextView' and node.get('text')]
    except (ElementTree.ParseError, subprocess.CalledProcessError, subprocess.TimeoutExpired):
        return ['screen could not be read']


def find(label, scroll=False, timeout=40, prefix=False, field=False, actionable=False, optional=False):
    until = time.monotonic() + timeout
    while time.monotonic() < until:
        try:
            doc = screen.tree()
        except (ElementTree.ParseError, subprocess.CalledProcessError, subprocess.TimeoutExpired):
            time.sleep(1)
            continue
        node = next((n for n in doc.iter('node')
                     if n.get('package') == screen.PACKAGE
                     and (not field or n.get('class') == 'android.widget.EditText')
                     and (not actionable or n.get('clickable') == 'true' and n.get('class') != 'android.widget.EditText')
                     and any(n.get(k, '').startswith(label) if prefix else n.get(k) == label
                             for k in ('content-desc', 'text'))), None)
        if node is not None:
            return node
        if scroll:
            swipe_content(doc)
        time.sleep(0.7)
    if optional:
        return None
    raise RuntimeError(f'Could not reach {label!r} in the installed app. Visible status: {visible_status()}')


def press(label, scroll=False, timeout=40, **options):
    """Tap a control once it stops moving. A choice above it can shift the page after its position is read."""
    node = find(label, scroll=scroll, timeout=timeout, **options)
    # Counted from here. Scrolling down a long page to the control can take more than 15 seconds on its own.
    until = time.monotonic() + 15
    while time.monotonic() < until:
        time.sleep(0.5)
        latest = find(label, scroll=scroll, **options)
        if latest.attrib['bounds'] == node.attrib['bounds']:
            tap(latest)
            return latest
        node = latest
    raise RuntimeError(f'{label!r} did not stop moving')


def read_outcome(label, prefix=False):
    # After submitting, the form can shrink and place its receipt above the old button.
    try:
        return find(label, timeout=5, prefix=prefix)
    except RuntimeError:
        pass
    document = screen.tree()
    display = max((node for node in document.iter("node")
                   if node.get("package") == screen.PACKAGE),
                  key=lambda node: screen.area(node.attrib["bounds"]))
    left, top, right, bottom = screen.rect(display.attrib["bounds"])
    middle = str((left + right) // 2)
    for _ in range(2):
        screen.adb("shell", "input", "swipe", middle, str(top + (bottom-top)//4),
                        middle, str(top + 3*(bottom-top)//4), "300")
    return find(label, scroll=True, timeout=ANSWER, prefix=prefix)


def product_capture(target):
    assistant_target = Path(target).with_name('Onesa.png')
    screen.adb('shell','am','start','-a','android.intent.action.VIEW',
               '-d', 'diasporaunlocked://onesa-ai-chat', screen.PACKAGE)
    screen.wait_for_label('Plan three days in Victoria Falls')
    screen.capture(assistant_target)
    open_home()
    press('Browse Zimbabwean products', True)
    find('Search products')
    product = press('View details for ', scroll=True, timeout=ANSWER, prefix=True)
    name = product.get('content-desc', '').removeprefix('View details for ')
    if not name:
        raise RuntimeError('Missing accessible product name')
    find(name, timeout=ANSWER)
    find('Indicative price:', prefix=True)
    screen.capture(Path(target))
    print('PASS installed Android product details and indicative price')


# Android writes "Intent { act=... }" for an open screen and "START u0 {act=... }" for a launch.
KIWI_LINK = re.compile(r'(?:Intent|START u\d+) \{[^\n]*?act=android\.intent\.action\.VIEW[^\n]*?'
                       r'dat=https?://(?:[\w-]+\.)*kiwi\.com(?:[/ ?}]|$)', re.MULTILINE)


def describe_launch(state):
    # Host names and activity names only. Booking links can hold search details.
    hosts = re.findall(r'act=android\.intent\.action\.VIEW[^\n]*?dat=(https?://[^/ ?}]+)', state)
    active = re.findall(r'ResumedActivity[=:][^\n]*?([\w.]+/[\w.]+)', state)
    return f'Web links opened: {sorted(set(hosts))}. Active screens: {sorted(set(active))}. App status: {visible_status()}'


OFFER = 'Check current provider details'
NO_OPTIONS = 'No options were returned for this search. Try different dates or locations.'
SEARCH_FAILURES = {
    'Could not complete the supplier search. Keep your trip details and try again later.': 'supplier search failed',
    'The request timed out. Please try again.': 'request timed out',
    'Could not connect. Check your connection and try again.': 'connection failed',
    'The travel response was invalid. Please try again.': 'response did not match the travel contract',
    'Enter each child’s age from 0 to 17.': 'child age was not accepted',
    "Enter the guest's nationality as a country name, such as Zimbabwe or South Africa, or its two-letter code.": 'nationality was not accepted',
}


def search_provider(button):
    """Search, wait for the app to finish, then read down the page from the button. Returns OFFER or NO_OPTIONS."""
    press(button, scroll=True)
    ran = find('Searching…', timeout=5, optional=True) is not None
    find(button, timeout=ANSWER)
    seen, previous = [], None
    until = time.monotonic() + 90
    while time.monotonic() < until:
        try:
            doc = screen.tree()
        except (ElementTree.ParseError, subprocess.CalledProcessError, subprocess.TimeoutExpired):
            time.sleep(1)
            continue
        for outcome in (OFFER, NO_OPTIONS):
            if screen.node_for(doc, outcome) is not None:
                return outcome
        for label, reason in SEARCH_FAILURES.items():
            if screen.node_for(doc, label) is not None:
                raise RuntimeError(f'{button}: the app reported that the {reason}')
        # Public status text only. Inputs can hold personal details.
        texts = [node.get('text') for node in doc.iter('node') if node.get('package') == screen.PACKAGE
                 and node.get('class') == 'android.widget.TextView' and node.get('text')]
        if texts == previous:
            break  # The end of the page.
        previous = texts
        seen += [text for text in texts if text not in seen]
        swipe_content(doc)
        time.sleep(0.7)
    raise RuntimeError(f'{button}: no result or known error. Seen searching: {ran}. Page from the button down: {seen}')


def flight():
    # Round trips have no single-booking flights on some dates. One-way trips do.
    press('One way',True)
    if search_provider('Search Kiwi.com') != OFFER:
        raise RuntimeError(f'Kiwi.com search: {NO_OPTIONS}')
    press(OFFER,True)
    find('Continue to Kiwi.com',True,ANSWER)
    screen.adb('logcat', '-c')
    press('Continue to Kiwi.com',True)
    state=''
    deadline=time.monotonic()+20
    while time.monotonic()<deadline:
        # Chrome's welcome screen can replace the link in the list of open screens. The launch log keeps it.
        launches=screen.adb('logcat','-d','-v','brief','-s','ActivityTaskManager:I').decode(errors='replace')
        state=launches+screen.adb('shell','dumpsys','activity','activities').decode()
        # Verify the immediately launched activity's VIEW intent, host, and foreground browser separately.
        intents=KIWI_LINK.search(state)
        foreground=re.search(r'(?:mResumedActivity|topResumedActivity)[^\n]*(?:com\.android\.(?:chrome|browser)|org\.chromium)',state)
        if intents and foreground:
            print('PASS installed Android direct Kiwi.com handoff; browser foreground, matching Android VIEW intent')
            return
        time.sleep(1)
    raise RuntimeError('Provider launch did not expose both the Kiwi.com intent and foreground browser. '
                       + describe_launch(state))


def sign_in():
    open_home()
    open_app_link('login')
    screen.wait_for_label('Welcome back')
    email = 'qa-' + uuid4().hex[:12] + '@example.test'
    type_in_field('Email address', email)
    if find('Email address', field=True).get('text') != email:
        raise RuntimeError('Sign-in form did not retain the complete synthetic address')
    type_in_field('Password', 'FixtureOnly123!')
    rejection = 'Invalid email or password.'
    for _ in range(2):
        press('Sign in', scroll=True, actionable=True)
        try:
            read_outcome(rejection)
        except RuntimeError as error:
            raise RuntimeError(f'Expected the credential rejection. Visible status: {visible_status()}') from error
    if find('Email address', field=True).get('text') != email:
        raise RuntimeError('Email lost after retry')
    print('PASS native sign-in rejected synthetic identity twice and kept its email for retry', flush=True)


def recover_missing_reset_link():
    open_home()
    open_app_link('reset-password?next=%2Ftravel%2Fstays')
    press('Request a new reset link', scroll=True)
    find('Send reset instructions', scroll=True)
    find('Email address')
    print('PASS Android missing reset link opens the email recovery form')


def open_home():
    # A browser left loading a provider's page can slow the emulator for the next check.
    screen.adb('shell', 'am', 'force-stop', 'com.android.chrome')
    screen.adb('shell', 'am', 'force-stop', screen.PACKAGE)
    # Waiting for the screen itself allows a slow start. A link opened before then can be lost.
    screen.adb('shell', 'am', 'start', '-n', screen.PACKAGE + '/.MainActivity')
    screen.wait_for_label('Plan your next trip home')


def open_app_link(path):
    screen.adb('shell', 'am', 'start', '-a', 'android.intent.action.VIEW',
               '-d', 'diasporaunlocked://' + path, screen.PACKAGE)


def type_in_field(label, value):
    press(label, scroll=True, field=True)
    screen.adb('shell', 'input', 'text', value)
    # Exit the software keyboard only when the input method actually opened it.
    if 'mInputShown=true' in screen.adb('shell', 'dumpsys', 'input_method').decode():
        screen.adb('shell', 'input', 'keyevent', 'KEYCODE_BACK')


def care_lookup():
    open_home()
    press('Find funeral cover providers', scroll=True)
    press('How can I cover funeral costs for a relative in Zimbabwe?', scroll=True)
    for label, country in [('Where do you live?', 'Germany'),
                           ('Where does the person you want to cover live?', 'Zimbabwe')]:
        type_in_field(label, country)
        press(country, scroll=True, actionable=True)
    find('Read the cash funeral plan at ZB', scroll=True)
    print('PASS installed Android family funeral cover lookup for a German resident and a relative in Zimbabwe')


def family_stay():
    open_home()
    press('Find a stay', scroll=True)
    find('Choose the city or area where you want to stay.')
    type_in_field('Guest nationality (country)', 'Germany')
    press('Edit travellers and currency', scroll=True)
    press('Add an adult', scroll=True)
    press('Add a child', scroll=True)
    type_in_field('Child 1 age (0–17)', '6')
    outcome = 'a stay' if search_provider('Search Pilot') == OFFER else 'no options'
    print(f'PASS installed Android Pilot family search returned {outcome}', flush=True)


def planner_and_guide():
    open_home()
    open_app_link('onesa')
    press('Plan three days in Victoria Falls', scroll=True)
    find('Open trip planner')
    open_app_link('business-guides/farming')
    find('Farming and food production guide')
    find('Open farming and food production guide')
    print('PASS installed Android Onesa itinerary and farming bookmark reached their website handoff screens')


if __name__=='__main__':
    if len(sys.argv) == 3 and sys.argv[1] == 'product':
        try:
            product_capture(sys.argv[2])
        except Exception:
            print(screen.describe_networks(), flush=True)
            raise
        sys.exit(0)
    failures=[]
    for name,work in [('Direct flight handoff',flight),('Sign-in retry',sign_in),('Missing reset link',recover_missing_reset_link),
                      ('Care provider lookup',care_lookup),('Family stay search',family_stay),
                      ('Planner and business guide',planner_and_guide)]:
        try: work()
        except Exception as error: failures.append(name);print(f'{name} not verified: {error}',flush=True)
    if failures: raise SystemExit('Live Android checks did not pass: '+', '.join(failures)+'. '+screen.describe_networks())
