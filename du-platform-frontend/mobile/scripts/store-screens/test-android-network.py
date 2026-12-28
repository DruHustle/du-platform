#!/usr/bin/env python3
"""Check that the app is tested only on an emulator with internet, against a stand-in for the emulator."""
import contextlib
import importlib.util
import io
from pathlib import Path
import subprocess
import sys
import unittest
from unittest import mock

sys.dont_write_bytecode = True
HELPER = Path(__file__).resolve().with_name('capture-android.py')
spec = importlib.util.spec_from_file_location('capture_android', HELPER)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

# Shortened from a real Android 15 emulator. The last two lines are not networks, although both say VALIDATED.
DUMP = '''NetworkProviders for:
Active default network: {active}

Current Networks:
{networks}

Network Requests:
      NetworkRequest [ LISTEN id=15, [ Capabilities: INTERNET&NOT_RESTRICTED&TRUSTED&VALIDATED&NOT_VCN_MANAGED Uid: 1000 ] ]
  NetworkOffer [ Provider Id (1) Score(Policies : EVER_EVALUATED&EVER_VALIDATED&IS_VALIDATED ; KeepConnected : 0) Caps [ Transports: WIFI ] ]
'''
LINE = ('  NetworkAgentInfo{{network{{{number}}}  handle{{432902426637}}  ni{{{kind} CONNECTED extra: }} Score(Policies : '
        'TRANSPORT_PRIMARY&EVER_EVALUATED&EVER_VALIDATED ; KeepConnected : 0)  lp{{{{InterfaceName: wlan0 DnsAddresses: [ /10.0.2.3 ]}}}}  '
        'nc{{[ Transports: {kind} Capabilities: INTERNET&NOT_RESTRICTED&TRUSTED&NOT_VPN{valid}&NOT_ROAMING LinkUpBandwidth>=14Kbps ]}}')
NUMBERS = {'CELLULAR': 100, 'WIFI': 101}
NEVER = float('inf')


class Emulator:
    """Answer like adb on a phone whose connections reach the internet at a given time, or after a given repair.

    wifi, mobile: when each connection of a fresh start reaches the internet, in seconds.
    join: which attempt at joining Wi-Fi again works. restart: whether mobile data works after airplane mode.
    delay: how long Android needs to notice. misses: how many airplane mode commands it ignores.
    stalls: commands that take effect once but never answer.
    """

    def __init__(self, wifi=NEVER, mobile=NEVER, join=0, restart=False, delay=0, misses=0, stalls=(), computer_online=True):
        self.ready = {'WIFI': wifi, 'CELLULAR': mobile}
        self.join, self.restart, self.delay, self.misses = join, restart, delay, misses
        self.stalls, self.computer_online = list(stalls), computer_online
        self.joins, self.airplane, self.sent, self.clock = 0, '0', [], 0.0

    def dump(self):
        works = {kind: self.airplane == '0' and self.ready[kind] <= self.clock for kind in NUMBERS}
        used = next((kind for kind in ('WIFI', 'CELLULAR') if works[kind]), 'WIFI')
        return DUMP.format(active=NUMBERS[used], networks='\n'.join(
            LINE.format(number=number, kind=kind, valid='&VALIDATED' if works[kind] else '') for kind, number in NUMBERS.items()))

    def adb(self, *args, timeout=25):
        command = ' '.join(args[1:] if args[0] == 'shell' else args)
        self.sent.append(command)
        answer = self.answer(command)
        if command in self.stalls:
            self.stalls.remove(command)
            raise subprocess.TimeoutExpired(command, timeout)
        return answer

    def answer(self, command):
        if command == 'dumpsys connectivity':
            return self.dump().encode()
        if command == 'cmd wifi list-networks':
            return (b'Network Id      SSID                         Security type\n'
                    b'0            AndroidWifi                      open\n0            AndroidWifi                      owe^\n')
        if command == 'cmd wifi connect-network AndroidWifi open':
            self.joins += 1
            self.ready['WIFI'] = self.clock + self.delay if self.joins == self.join else NEVER
        if command.startswith('cmd connectivity airplane-mode '):
            if self.misses:
                self.misses -= 1
            elif command.endswith('enable'):
                # Android does not rejoin a Wi-Fi network by itself after it gave up on it.
                self.airplane, self.ready = '1', {'WIFI': NEVER, 'CELLULAR': NEVER}
            else:
                self.airplane = '0'
                self.ready['CELLULAR'] = self.clock + self.delay if self.restart else NEVER
        if command == 'settings get global airplane_mode_on':
            return self.airplane.encode() + b'\n'
        return b''

    def sleep(self, seconds):
        self.clock += seconds

    def urlopen(self, *_, **__):
        if not self.computer_online:
            raise OSError('Network is unreachable')
        answer = mock.MagicMock()
        answer.__enter__.return_value.status = 204
        return answer

    def run(self, work=module.require_internet):
        output = io.StringIO()
        with mock.patch.object(module, 'adb', self.adb), mock.patch.object(module.time, 'sleep', self.sleep), \
                mock.patch.object(module.time, 'monotonic', lambda: self.clock), \
                mock.patch.object(module, 'urlopen', self.urlopen), contextlib.redirect_stdout(output):
            try:
                work()
            finally:
                self.output = output.getvalue()
        return self.output

    def repairs(self):
        return [command for command in self.sent if command.startswith(('cmd wifi ', 'cmd connectivity '))]


JOINING = ['cmd wifi set-wifi-enabled enabled', 'cmd wifi list-networks', 'cmd wifi forget-network 0',
           'cmd wifi connect-network AndroidWifi open']


class InternetTests(unittest.TestCase):
    def test_an_emulator_with_internet_is_left_alone(self):
        for online in ({'wifi': 0, 'mobile': 0}, {'wifi': 0}, {'mobile': 0}):
            with self.subTest(online=online):
                emulator = Emulator(**online)
                output = emulator.run()
                self.assertEqual(emulator.repairs(), [])
                self.assertNotIn('::', output)
                self.assertEqual(output.count('WITHOUT internet'), 2 - len(online), 'a single fault is still named')

    def test_a_slow_start_is_waited_for(self):
        emulator = Emulator(mobile=40)
        self.assertNotIn('::', emulator.run())
        self.assertEqual(emulator.repairs(), [])
        self.assertGreaterEqual(emulator.clock, 40)

    def test_an_emulator_that_cannot_be_read_yet_is_asked_again(self):
        emulator = Emulator(mobile=0, stalls=['dumpsys connectivity'] * 3)
        self.assertNotIn('::', emulator.run())
        self.assertEqual(emulator.repairs(), [])

    def test_a_request_that_says_validated_is_not_a_network_with_internet(self):
        emulator = Emulator()
        emulator.run(lambda: self.assertEqual(module.networks(), [(False, 'CELLULAR', False), (True, 'WIFI', False)]))

    def test_internet_over_a_network_that_is_not_in_use_does_not_count(self):
        emulator = Emulator(mobile=0)
        emulator.dump = lambda: Emulator.dump(emulator).replace('network: 100', 'network: 101')
        emulator.run(lambda: self.assertFalse(module.internet_within(5)))

    def test_no_network_at_all(self):
        emulator = Emulator()
        emulator.dump = lambda: DUMP.format(active='none', networks='')
        emulator.run(lambda: self.assertEqual(module.describe_networks(), "Android's last network check: no network"))
        emulator.run(lambda: self.assertFalse(module.internet_within(0)))

    def test_wifi_is_forgotten_and_joined_again(self):
        emulator = Emulator(join=1, delay=30)
        output = emulator.run()
        self.assertEqual(emulator.repairs(), JOINING)
        self.assertRegex(output, r"(?m)^::warning::The Android emulator started without internet\. It came online after joining Wi-Fi again\. "
                                 r"Android's last network check: CELLULAR WITHOUT internet, WIFI in use with internet$")

    def test_mobile_data_restarts_even_when_android_misses_the_command(self):
        emulator = Emulator(restart=True, delay=30, misses=2)
        self.assertRegex(emulator.run(), r'(?m)^::warning::.* It came online after restarting both connections\. .*CELLULAR in use with internet')
        self.assertEqual(emulator.repairs(), JOINING + ['cmd connectivity airplane-mode enable'] * 3
                         + ['cmd connectivity airplane-mode disable'] + JOINING)

    def test_wifi_is_joined_once_more_after_airplane_mode(self):
        emulator = Emulator(join=2, delay=5)
        self.assertRegex(emulator.run(), r'(?m)^::warning::.* It came online after restarting both connections\. .*WIFI in use with internet')

    def test_the_fault_is_recorded_before_any_repair(self):
        emulator = Emulator(join=1)
        output = emulator.run()
        before = emulator.sent[:emulator.sent.index(JOINING[0])]
        for command in ('ip route show table all', 'dumpsys wifi', 'logcat -b all -d'):
            self.assertTrue(any(sent.startswith(command) for sent in before), command)
        self.assertIn('The computer running the emulator is online (answer 204).', output)

    def test_a_fault_that_cannot_be_recorded_is_still_repaired(self):
        emulator = Emulator(join=1, computer_online=False)
        answer = emulator.adb

        def adb(*args, **options):
            if ' || true' in args[-1]:
                raise subprocess.CalledProcessError(255, args)
            return answer(*args, **options)
        emulator.adb = adb
        output = emulator.run()
        self.assertIn('Ways out: could not be read', output)
        self.assertIn('The computer running the emulator could not reach the internet either: Network is unreachable', output)
        self.assertIn('::warning::', output)

    def test_a_repair_that_cannot_run_does_not_stop_the_next_one(self):
        emulator = Emulator(restart=True, stalls=JOINING)
        self.assertIn('It came online after restarting both connections.', emulator.run())

    def test_a_stalled_command_does_not_leave_the_phone_disconnected(self):
        emulator = Emulator(restart=True, stalls=['settings get global airplane_mode_on'])
        self.assertIn('It came online after restarting both connections.', emulator.run())
        self.assertEqual(emulator.airplane, '0')
        emulator = Emulator(join=1, stalls=['cmd wifi forget-network 0'])
        self.assertIn('It came online after joining Wi-Fi again.', emulator.run())

    def test_the_app_is_not_installed_without_internet(self):
        emulator = Emulator()
        with mock.patch.object(sys, 'argv', ['capture-android.py', '/nonexistent/phone', 'app.apk']), \
                mock.patch.object(Path, 'mkdir'), self.assertRaisesRegex(
                    RuntimeError, 'The Android emulator has no internet, so the app was not tested'):
            emulator.run(module.main)
        self.assertRegex(emulator.output, r'(?m)^::error::The Android emulator has no internet, so the app was not tested\. .*WITHOUT internet$')
        self.assertFalse([command for command in emulator.sent if command.startswith(('install', 'am start'))])
        self.assertEqual(emulator.airplane, '0')
        self.assertLess(emulator.clock, 200)


if __name__ == '__main__':
    unittest.main()
