#!/usr/bin/env python3
"""Accept only a current App Store profile for this app. Prints its UUID and app ID prefix."""
import datetime
import plistlib
import re
import sys
from pathlib import Path


def check(profile, team, package, now):
    rights = profile.get('Entitlements', {})
    prefix, _, name = rights.get('application-identifier', '').partition('.')
    expires = profile.get('ExpirationDate')
    if profile.get('TeamIdentifier') != [team]:
        raise ValueError('The provisioning profile belongs to another Apple team.')
    if name != package:
        raise ValueError(f'The provisioning profile is not for {package}.')
    if expires is None or expires <= now:
        raise ValueError('The provisioning profile has expired.')
    if (profile.get('ProvisionedDevices') or profile.get('ProvisionsAllDevices')
            or rights.get('get-task-allow') is not False):
        raise ValueError('Choose an App Store distribution profile.')
    if 'com.apple.developer.associated-domains' not in rights:
        raise ValueError('Turn on Associated Domains for the app ID, then create the profile again.')
    if not re.fullmatch(r'[0-9a-fA-F-]{36}', profile.get('UUID', '')):
        raise ValueError('The provisioning profile has no valid UUID.')
    return profile['UUID'], prefix


if __name__ == '__main__':
    path, team, package = sys.argv[1:]
    utc = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)
    try:
        print(*check(plistlib.loads(Path(path).read_bytes()), team, package, utc), sep='\n')
    except ValueError as error:
        sys.exit(str(error))
