#!/usr/bin/env python3
"""Exercise the store signing checks with made-up profiles and settings."""
import copy
import datetime
import importlib.util
import os
from pathlib import Path
import subprocess
import unittest

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('check_ios_profile', HERE / 'check-ios-profile.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

NOW = datetime.datetime(2026, 12, 24)
PACKAGE = 'com.diasporaunlocked.app'
PROFILE = {
    'UUID': '00000000-1111-2222-3333-444444444444',
    'TeamIdentifier': ['TEAM000001'],
    'ExpirationDate': datetime.datetime(2027, 12, 24),
    'Entitlements': {'application-identifier': 'PREFIX0001.' + PACKAGE, 'get-task-allow': False,
                     'com.apple.developer.associated-domains': '*'},
}


class ProfileCheck(unittest.TestCase):
    def check(self, change=lambda profile: None):
        profile = copy.deepcopy(PROFILE)
        change(profile)
        return module.check(profile, 'TEAM000001', PACKAGE, NOW)

    def test_accepts_the_app_store_profile(self):
        self.assertEqual(self.check(), (PROFILE['UUID'], 'PREFIX0001'))

    def test_rejects_unsuitable_profiles(self):
        rights = 'Entitlements'
        cases = {
            'another Apple team': lambda p: p.update(TeamIdentifier=['TEAM000002']),
            'is not for': lambda p: p[rights].update({'application-identifier': 'PREFIX0001.other.app'}),
            'expired': lambda p: p.update(ExpirationDate=NOW),
            'App Store distribution': lambda p: p.update(ProvisionedDevices=['device']),
            'App Store distribution profile': lambda p: p[rights].update({'get-task-allow': True}),
            'Associated Domains': lambda p: p[rights].pop('com.apple.developer.associated-domains'),
            'UUID': lambda p: p.update(UUID='../profile'),
        }
        for message, change in cases.items():
            with self.subTest(message), self.assertRaisesRegex(ValueError, message):
                self.check(change)


class RequiredValues(unittest.TestCase):
    def run_check(self, **values):
        return subprocess.run(['bash', HERE / 'require-values.sh', 'FIRST', 'SECOND'], text=True,
                              capture_output=True, env={'PATH': os.environ['PATH'], **values})

    def test_names_every_missing_setting_without_its_value(self):
        result = self.run_check(SECOND=' \n')
        self.assertEqual(result.returncode, 1)
        self.assertIn('FIRST SECOND', result.stderr)
        result = self.run_check(FIRST='private-value')
        self.assertEqual(result.returncode, 1)
        self.assertNotIn('private-value', result.stdout + result.stderr)

    def test_accepts_complete_settings(self):
        self.assertEqual(self.run_check(FIRST='a', SECOND='b').returncode, 0)


if __name__ == '__main__':
    unittest.main()
