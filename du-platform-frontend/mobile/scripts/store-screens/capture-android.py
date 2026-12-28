"""Exercise the installed Release APK using its actual accessibility hierarchy."""
import io
import re
from pathlib import Path
import subprocess
import sys
import time
from urllib.request import urlopen
from xml.etree import ElementTree


PACKAGE = 'com.diasporaunlocked.app'


def adb(*args, timeout=25):
    return subprocess.run(['adb', *args], check=True, capture_output=True, timeout=timeout).stdout


def tree():
    adb('shell', 'uiautomator', 'dump', '/sdcard/du-screens.xml')
    return ElementTree.fromstring(adb('exec-out', 'cat', '/sdcard/du-screens.xml'))


def node_for(document, label):
    return next((node for node in document.iter('node') if node.get('package') == PACKAGE
                 and label in (node.get('text'), node.get('content-desc'))), None)


def wait_for_label(label):
    deadline = time.monotonic() + 65
    document = ElementTree.Element('hierarchy')
    launcher_retries = 0
    while time.monotonic() < deadline:
        try:
            document = tree()
        except (ElementTree.ParseError, subprocess.CalledProcessError, subprocess.TimeoutExpired):
            time.sleep(1)
            continue
        node = node_for(document, label)
        if node is not None:
            return node
        if launcher_retries < 2 and close_unresponsive_launcher(document):
            launcher_retries += 1
            # The system dialog interrupts startup even when the app itself is healthy.
            # Restore its existing task and recheck the original accessibility label.
            adb('shell', 'am', 'start', '-n', PACKAGE + '/.MainActivity')
            deadline = time.monotonic() + 65
        time.sleep(1)
    visible = [(n.get('package'), n.get('text'), n.get('content-desc')) for n in document.iter('node') if n.get('text') or n.get('content-desc')]
    raise RuntimeError(f'{label!r} was not visible. Public screen labels: {visible[:35]}')


def close_unresponsive_launcher(document):
    system_nodes = [node for node in document.iter('node') if node.get('package') == 'android']
    if not any(node.get('text', '').replace('’', "'") == "Pixel Launcher isn't responding"
               for node in system_nodes):
        return False
    close = next((node for node in system_nodes if node.get('text') == 'Close app'
                  and node.get('clickable') == 'true' and node.get('enabled') == 'true'), None)
    if close is None:
        return False
    x1, y1, x2, y2 = rect(close.attrib['bounds'])
    adb('shell', 'input', 'tap', str((x1+x2)//2), str((y1+y2)//2))
    return True


def capture(output):
    from PIL import Image
    png = adb('exec-out', 'screencap', '-p')
    if not png.startswith(b'\x89PNG\r\n\x1a\n'):
        raise ValueError('Android did not return a PNG')
    # Google Play accepts 24-bit PNGs without an alpha channel. Keep every pixel and the original resolution.
    with Image.open(io.BytesIO(png)) as captured:
        if captured.mode not in ('RGB', 'RGBA'):
            raise RuntimeError('Unexpected Android capture pixel format')
        if captured.mode == 'RGBA' and captured.getextrema()[-1] != (255, 255):
            raise RuntimeError('Unexpected transparent pixels in Android capture')
        captured.convert('RGB').save(output, format='PNG')


def networks():
    """Every network Android has: whether it is in use, its kind, and whether Android reached the internet over it."""
    dump = adb('shell', 'dumpsys', 'connectivity').decode(errors='replace')
    active = re.search(r'^Active default network: (\d+)', dump, re.MULTILINE)
    # Read each network's own line. Requests for a network are listed too, and some of them also say VALIDATED.
    found = re.findall(r'^ *NetworkAgentInfo\{network\{(\d+)\}.*?Transports: (\S+) Capabilities: (\S+)', dump, re.MULTILINE)
    return [(active is not None and number == active[1], kind, 'VALIDATED' in capabilities.split('&'))
            for number, kind, capabilities in found]


def describe_networks():
    try:
        found = networks()
    except (subprocess.CalledProcessError, subprocess.TimeoutExpired):
        return "Android's last network check: could not be read"
    return "Android's last network check: " + (', '.join(
        f"{kind}{' in use' if used else ''} {'with' if works else 'WITHOUT'} internet" for used, kind, works in found) or 'no network')


def internet_within(seconds):
    until = time.monotonic() + seconds
    while True:
        try:
            if any(used and works for used, _, works in networks()):
                return True
        except (subprocess.CalledProcessError, subprocess.TimeoutExpired):
            pass
        if time.monotonic() >= until:
            return False
        time.sleep(1)


def describe_fault():
    """What the emulator knows about its connections, and whether the computer it runs on is online."""
    print(describe_networks())
    for title, command in [
            ('Ways out', "ip route show table all | grep default | grep -v dummy0"),
            ('Wi-Fi given up by Android', "dumpsys wifi | grep -o 'NETWORK_SELECTION_DISABLED_NO_INTERNET[A-Z_]*' | sort | uniq -c"),
            ('Start-up log', "logcat -b all -d | grep -E 'Error adding route|DEFAULT_DATA_UNSELECTED' | tail -n 12")]:
        try:
            print(f"{title}:\n{adb('shell', command + ' || true').decode(errors='replace').strip() or 'nothing found'}")
        except (subprocess.CalledProcessError, subprocess.TimeoutExpired):
            print(f'{title}: could not be read')
    try:
        with urlopen('https://www.google.com/generate_204', timeout=10) as answer:
            print(f'The computer running the emulator is online (answer {answer.status}).')
    except OSError as error:
        print(f'The computer running the emulator could not reach the internet either: {error}')


def rejoin_wifi():
    # Android gives up on a Wi-Fi network that never had internet and remembers it, so switching Wi-Fi off and on is not enough.
    try:
        adb('shell', 'cmd', 'wifi', 'set-wifi-enabled', 'enabled')
        saved = adb('shell', 'cmd', 'wifi', 'list-networks').decode()
        for number in sorted(set(re.findall(r'^(\d+)\s', saved, re.MULTILINE))):
            adb('shell', 'cmd', 'wifi', 'forget-network', number)
    finally:
        adb('shell', 'cmd', 'wifi', 'connect-network', 'AndroidWifi', 'open')


def switch_airplane_mode(state, setting):
    # Android can miss the command while it is still starting.
    for _ in range(5):
        adb('shell', 'cmd', 'connectivity', 'airplane-mode', state)
        time.sleep(2)
        if adb('shell', 'settings', 'get', 'global', 'airplane_mode_on').strip() == setting:
            return


def restart_connections():
    try:
        switch_airplane_mode('enable', b'1')
    finally:
        switch_airplane_mode('disable', b'0')
    # Mobile data returns by itself. Wi-Fi does not when Android has given up on it.
    rejoin_wifi()


def require_internet():
    """Test the app only on an emulator that is online.

    Two faults can happen while the emulator starts: Wi-Fi joins without a way out, and mobile data never comes up.
    Either one alone goes unnoticed. With both, every live check fails although nothing is wrong with the app.
    """
    if internet_within(60):
        print(describe_networks(), flush=True)
        return
    describe_fault()
    for name, repair in [('joining Wi-Fi again', rejoin_wifi), ('restarting both connections', restart_connections)]:
        try:
            repair()
        except (subprocess.CalledProcessError, subprocess.TimeoutExpired) as error:
            print(f'{name} failed: {error}')
        if internet_within(45):
            # A warning on the run, so that these repairs can be counted.
            print(f'::warning::The Android emulator started without internet. It came online after {name}. {describe_networks()}', flush=True)
            return
    reason = f'The Android emulator has no internet, so the app was not tested. {describe_networks()}'
    print(f'::error::{reason}', flush=True)
    raise RuntimeError(reason)


def main():
    output = Path(sys.argv[1]); output.mkdir(parents=True, exist_ok=True)
    width, height, density = {'phone': (1080, 1920, 420), 'tablet': (1440, 2560, 300)}[output.name]
    adb('shell', 'wm', 'size', f'{width}x{height}')
    adb('shell', 'wm', 'density', str(density))
    adb('shell', 'settings', 'put', 'system', 'accelerometer_rotation', '0')
    adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP')
    adb('shell', 'wm', 'dismiss-keyguard')
    require_internet()
    adb('install', '-r', sys.argv[2], timeout=120); adb('shell', 'am', 'start', '-n', PACKAGE + '/.MainActivity')
    wait_for_label('Plan your next trip home')
    # Android may still be redrawing its own bottom bar after the change of screen size above.
    time.sleep(3)
    capture(output / 'Home.png')
    for attempt in range(4):
        current = tree()
        flights = node_for(current, 'Search flights')
        if flights is not None:
            break
        if attempt == 3:
            raise RuntimeError('Search flights was unreachable after scrolling the Home screen.')
        # Use the current display bounds; tablet profiles may start in landscape.
        display = max((n for n in current.iter('node') if n.get('package') == PACKAGE),
                      key=lambda n: area(n.attrib['bounds']))
        x1, y1, x2, y2 = rect(display.attrib['bounds'])
        adb('shell', 'input', 'swipe', str((x1+x2)//2), str(y1+3*(y2-y1)//4), str((x1+x2)//2), str(y1+(y2-y1)//3), '450')
    x1, y1, x2, y2 = rect(flights.attrib['bounds'])
    adb('shell', 'input', 'tap', str((x1 + x2) // 2), str((y1 + y2) // 2))
    wait_for_label('Stays'); wait_for_label('Choose your departure and destination airports.')
    capture(output / 'Travel.png')


def rect(value):
    return list(map(int, re.fullmatch(r'\[(\d+),(\d+)\]\[(\d+),(\d+)\]', value).groups()))


def area(value):
    x1, y1, x2, y2 = rect(value)
    return (x2 - x1) * (y2 - y1)


if __name__ == '__main__':
    main()
