#!/usr/bin/env python3
"""Refuse a Play bundle that is missing native libraries or R8's mapping file, or asks for a blocked permission."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from xml.etree import ElementTree
from zipfile import BadZipFile, ZipFile

MOBILE = Path(__file__).resolve().parent.parent
ANDROID = '{http://schemas.android.com/apk/res/android}'
# Google Play reads this file from the bundle to turn crash reports back into the original names.
MAPPING = 'BUNDLE-METADATA/com.android.tools.build.obfuscation/proguard.map'


def expect(condition, message):
    if not condition:
        raise ValueError(message)


def check(bundle):
    settings = (MOBILE / 'android/gradle.properties').read_text().splitlines()
    abis, = [line.split('=', 1)[1] for line in settings if line.startswith('reactNativeArchitectures=')]
    expected = {abi.strip() for abi in abis.split(',')}
    with ZipFile(bundle) as archive:
        names = archive.namelist()
    actual = {name.split('/')[2] for name in names if re.fullmatch(r'base/lib/[^/]+/libreactnative[.]so', name)}
    expect(actual == expected, f'Missing or unexpected React Native libraries: expected {expected}, found {actual}')
    expect(MAPPING in names, 'The bundle has no R8 mapping file, so its code was not shrunk and renamed.')

    manifest = ElementTree.fromstring(subprocess.run(
        ('java', '-jar', os.environ['BUNDLETOOL_JAR'], 'dump', 'manifest', f'--bundle={bundle}'),
        check=True, stdout=subprocess.PIPE).stdout)
    blocked = set(json.loads((MOBILE / 'app.json').read_text())['expo']['android']['blockedPermissions'])
    asked = {entry.get(ANDROID + 'name') for entry in manifest if entry.tag.startswith('uses-permission')}
    expect(not asked & blocked, f'The bundle asks for blocked permissions: {", ".join(sorted(asked & blocked))}')
    print('Verified Play bundle ABIs:', ', '.join(sorted(actual)))
    print('Verified Play bundle permissions:', ', '.join(sorted(asked)))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('bundle', type=Path)
    try:
        check(parser.parse_args().bundle)
    except (KeyError, ValueError, OSError, BadZipFile, subprocess.CalledProcessError) as error:
        sys.exit(f'Play bundle check failed: {error}')
