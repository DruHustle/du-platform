"""Install the Release app on two simulators; export only named XCTest screenshots."""
import json
from pathlib import Path
import re
import os
import plistlib
import shutil
import subprocess
import sys
import time


def run(*args, **kwargs):
    return subprocess.run(args, check=True, **kwargs)


def simulator(inventory, model):
    ordered = sorted((k for k in inventory if '.iOS-' in k),
                     key=lambda k: tuple(map(int, re.findall(r'\d+', k.split('.iOS-')[-1]))), reverse=True)
    for runtime in ordered:
        for device in inventory[runtime]:
            if device.get('isAvailable') and model.fullmatch(device['name']):
                return device
    raise RuntimeError(f'No available simulator matching {model.pattern}')


def extract(folder, out, device_id, expected):
    tests = json.loads((folder / 'manifest.json').read_text())
    found = set()
    for test in tests:
        for attachment in test['attachments']:
            if attachment.get('deviceId') != device_id:
                continue
            name = attachment.get('suggestedHumanReadableName', '')
            match = re.match(r'^DU-(Home|Travel|Product)(?:\b|_)', name)
            if not match:
                continue
            source = folder / attachment['exportedFileName']
            if source.resolve().parent != folder.resolve() or source.read_bytes()[:8] != b'\x89PNG\r\n\x1a\n':
                raise ValueError(f'Invalid screenshot: {source.name}')
            view = match[1]
            if view in found:
                raise ValueError(f'Duplicate {view} capture')
            shutil.copyfile(source, out / f'{view}.png')
            found.add(view)
    if found != expected:
        raise ValueError(f'Missing named captures, found: {found}')


PACKAGE = 'com.diasporaunlocked.app'
SAFARI = 'com.apple.mobilesafari'
JOURNEYS = ('testCareLookupForFamilyInZimbabwe', 'testSearchForFamilyStay',
            'testPlannerExampleAndBusinessGuideBookmark', 'testDirectFlightHandoff',
            'testRejectedSignInCanRetry', 'testMissingResetLinkOpensRecoveryForm')


def skip_recording(test_run):
    """Xcode films every check, which takes up to two of the runner's four cores. Nobody keeps the film."""
    with open(test_run, 'rb') as source:
        settings = plistlib.load(source)
    configurations = settings.get('TestConfigurations')
    targets = ([target for item in configurations for target in item['TestTargets']] if configurations
               else [value for key, value in settings.items() if not key.startswith('__')])
    for target in targets:
        target['PreferredScreenCaptureFormat'] = 'screenshots'
        target['SystemAttachmentLifetime'] = 'keepNever'
    with open(test_run, 'wb') as output:
        plistlib.dump(settings, output)


def journey(name, test_run, udid, result):
    return subprocess.run(['xcodebuild', 'test-without-building', '-xctestrun', str(test_run),
        '-parallel-testing-enabled', 'NO', '-destination', f'id={udid}', '-resultBundlePath', str(result),
        '-only-testing:DUNativeSmokeUITests/DUNativeSmokeTests/' + name]).returncode


def start_simulator(udid, calm=120, longest=600):
    """Start the simulator, then wait for its first-start background work to die down.

    That work can push the Mac's load past 600, and iOS has stopped the test runner before a check began.
    """
    run('xcrun', 'simctl', 'bootstatus', udid, '-b')
    began = time.monotonic()
    first = load = os.getloadavg()[0]
    while load > calm and time.monotonic() - began < longest:
        time.sleep(15)
        load = os.getloadavg()[0]
    print(f'Simulator ready: load {first:.0f}, then {load:.0f} after {time.monotonic() - began:.0f} s', flush=True)


def first_launch(udid, package):
    """Open an app once before the checks.

    Its first launch on a new simulator is far slower than later ones. It can pass the 20 seconds XCTest
    allows, which ends a check before the app opens. The checks still open the app themselves. Safari needs
    this too: the flight check hands over to it, and nothing else on a new simulator has opened it.
    """
    began = time.monotonic()
    opened = subprocess.run(['xcrun', 'simctl', 'launch', udid, package]).returncode == 0
    print(f'First launch of {package}: {"opened" if opened else "did not open"} after {time.monotonic() - began:.0f} s',
          flush=True)
    time.sleep(30)
    subprocess.run(['xcrun', 'simctl', 'terminate', udid, package])


def open_before_checks(udid, app, *others):
    run('xcrun', 'simctl', 'install', udid, str(app))
    for package in (PACKAGE, *others):
        first_launch(udid, package)


def repeat(names, times, test_run, udid, work, app):
    """Run chosen checks several times, to find or rule out an intermittent failure."""
    unknown = set(names) - {'testOpenProductFromHome', *JOURNEYS}
    if unknown:
        raise ValueError(f'Unknown iPhone checks: {sorted(unknown)}')
    start_simulator(udid)
    open_before_checks(udid, app, SAFARI)
    failures = 0
    for attempt in range(1, times + 1):
        for name in names:
            status = journey(name, test_run, udid, work / f'{name}-{attempt}.xcresult')
            failures += status != 0
            print(f'REPEAT {name} {attempt}/{times}: {"passed" if status == 0 else "failed"}', flush=True)
    if failures:
        raise RuntimeError(f'{failures} repeated iPhone checks did not pass.')


def main():
    root = Path(sys.argv[1]).resolve()
    work = root / 'work'
    work.mkdir(parents=True)
    data = work / 'derived'
    inventory = json.loads(run('xcrun', 'simctl', 'list', 'devices', 'available', '--json', capture_output=True).stdout)['devices']
    devices = {'iPhone': simulator(inventory, re.compile(r'iPhone .*Pro Max')),
               'iPad': simulator(inventory, re.compile(r'iPad Pro .*13-inch.*'))}
    run('xcodebuild', 'build-for-testing', '-workspace', 'ios/DiasporaUnlocked.xcworkspace',
        '-scheme', 'DUNativeSmoke', '-configuration', 'Release', '-sdk', 'iphonesimulator',
        '-destination', 'id=' + devices['iPhone']['udid'], '-derivedDataPath', str(data),
        'ONLY_ACTIVE_ARCH=YES', 'CODE_SIGN_IDENTITY=-', 'CODE_SIGNING_ALLOWED=YES', 'CODE_SIGNING_REQUIRED=YES')
    test_runs = list((data / 'Build' / 'Products').glob('*.xctestrun'))
    if len(test_runs) != 1:
        raise RuntimeError(f'Expected one simulator test configuration, got {test_runs}')
    skip_recording(test_runs[0])
    app = data / 'Build' / 'Products' / 'Release-iphonesimulator' / 'DiasporaUnlocked.app'
    chosen = os.environ.get('ONLY_JOURNEYS', '').split()
    if chosen:
        return repeat(chosen, int(os.environ.get('REPEAT_JOURNEYS') or 1), test_runs[0], devices['iPhone']['udid'], work, app)
    live_outcomes = []
    for family, device in devices.items():
        udid = device['udid']
        print(f'{family}: {device["name"]}', flush=True)
        start_simulator(udid)
        open_before_checks(udid, app, *([SAFARI] if family == 'iPhone' else []))
        out = root / 'screens' / family
        out.mkdir(parents=True)
        try:
            run('xcrun', 'simctl', 'status_bar', udid, 'override', '--time', '9:41')
            result = work / f'{family}.xcresult'
            run('xcodebuild', 'test-without-building', '-xctestrun', str(test_runs[0]), '-parallel-testing-enabled', 'NO',
                '-destination', f'id={udid}', '-resultBundlePath', str(result),
                '-only-testing:DUNativeSmokeUITests/DUNativeSmokeTests/testOpenTravelFromHome')
            folder = work / f'{family}-attachments'
            run('xcrun', 'xcresulttool', 'export', 'attachments', '--path', str(result), '--output-path', str(folder))
            extract(folder, out, udid, {'Home', 'Travel'})
            shop_result = work / f'{family}-Shop.xcresult'
            shop = subprocess.run(['xcodebuild', 'test-without-building', '-xctestrun', str(test_runs[0]),
                '-parallel-testing-enabled', 'NO', '-destination', 'id=' + udid, '-resultBundlePath', str(shop_result),
                '-only-testing:DUNativeSmokeUITests/DUNativeSmokeTests/testOpenProductFromHome'])
            live_outcomes.append((family + ' product detail', shop.returncode))
            if shop.returncode == 0:
                shop_folder = work / f'{family}-shop-attachments'
                run('xcrun', 'xcresulttool', 'export', 'attachments', '--path', str(shop_result), '--output-path', str(shop_folder))
                extract(shop_folder, out, udid, {'Product'})
            if family == 'iPhone':
                for name in JOURNEYS:
                    live_outcomes.append((name, journey(name, test_runs[0], udid, work / (name + '.xcresult'))))
        finally:
            run('xcrun', 'simctl', 'shutdown', udid)
    with open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as report:
        for name, status in live_outcomes:
            print(f'{name}: {"passed" if status == 0 else "not verified; see XCTest output"}', file=report)
    if any(status for _, status in live_outcomes):
        raise RuntimeError('One or more live iPhone journeys did not pass; independent screenshots were retained.')


if __name__ == '__main__':
    main()
