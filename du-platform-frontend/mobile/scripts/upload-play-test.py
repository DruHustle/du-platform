#!/usr/bin/env python3
"""Release a signed bundle to this app's internal testers on Google Play.

It writes to the internal testing track only, so nothing here reaches customers.
Google changes nothing until the last request, and a failure before it is undone.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import sys
import urllib.error
import urllib.parse
import urllib.request

PACKAGE = 'com.diasporaunlocked.app'
TRACK = 'internal'
NOTES_LANGUAGE = 'en-US'  # the app's default language in Play Console
NOTES_LIMIT = 500
API = 'https://androidpublisher.googleapis.com'


class Refused(ValueError):
    """Google answered the request with an error, so it changed nothing."""


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *details):
        return None


def reason(error):
    try:
        message = json.loads(error.read(65536))['error']['message']
    except Exception:
        return 'no reason given'
    return ' '.join(str(message).split())[:300]


def google(token):
    """Return a function that sends one request with this access token."""
    opener = urllib.request.build_opener(NoRedirect)

    def send(method, path, body=None):
        content = body if isinstance(body, bytes) else None if body is None else json.dumps(body).encode()
        request = urllib.request.Request(API + path, data=content, method=method, headers={
            'Authorization': 'Bearer ' + token,
            'Content-Type': 'application/octet-stream' if isinstance(body, bytes) else 'application/json',
        })
        try:
            with opener.open(request, timeout=300) as response:
                return json.loads(response.read() or b'{}')
        except urllib.error.HTTPError as error:
            if error.code < 500:
                raise Refused(f'Google refused the {method} request (HTTP {error.code}): {reason(error)}') from None
            raise ValueError(f'Google failed on the {method} request (HTTP {error.code}). '
                             'Check this build in Play Console before trying again.') from None
        except Exception:
            raise ValueError(f'Google did not answer the {method} request. '
                             'Check this build in Play Console before trying again.') from None

    return send


def expect(condition, message):
    if not condition:
        raise ValueError(message)


def release(send, bundle, version_code, version_name, notes=''):
    """Upload the bundle and give it to the internal testers in one Play edit."""
    digest = hashlib.sha256(bundle).hexdigest()
    wanted = {'name': f'{version_name} ({version_code})', 'versionCodes': [str(version_code)], 'status': 'completed'}
    if notes:
        expect(len(notes) <= NOTES_LIMIT, f'Shorten the release notes to {NOTES_LIMIT} characters.')
        wanted['releaseNotes'] = [{'language': NOTES_LANGUAGE, 'text': notes}]

    app = f'/androidpublisher/v3/applications/{PACKAGE}/edits'
    edit = f"{app}/{urllib.parse.quote(send('POST', app, {})['id'], safe='')}"
    finishing = False
    try:
        tracks = send('GET', edit + '/tracks').get('tracks', [])
        expect(any(track.get('track') == TRACK for track in tracks), 'Set up internal testing in Play Console first.')
        used = [int(code) for track in tracks for entry in track.get('releases', []) for code in entry.get('versionCodes', [])]
        expect(version_code > max(used, default=0),
               f'Google Play already has build {max(used, default=0)}. Raise the build number in every version file.')

        uploaded = send('POST', f'/upload{edit}/bundles?uploadType=media', bundle)
        expect(uploaded.get('versionCode') == version_code and uploaded.get('sha256', '').lower() == digest,
               'Google received a different bundle.')
        saved = send('PUT', f'{edit}/tracks/{TRACK}', {'track': TRACK, 'releases': [wanted]}).get('releases', [])
        expect([(entry.get('versionCodes'), entry.get('status')) for entry in saved] == [([str(version_code)], 'completed')],
               'Google recorded a different release.')
        send('POST', edit + ':validate')

        finishing = True
        send('POST', edit + ':commit?changesInReviewBehavior=ERROR_IF_IN_REVIEW')
    except BaseException as error:
        # Google drops an unfinished edit by itself, so a failed clean-up changes nothing.
        # After an unanswered commit the release may exist, so leave that edit alone.
        if not finishing or isinstance(error, Refused):
            try:
                send('DELETE', edit)
            except ValueError:
                print('The unfinished edit could not be removed. Google discards it by itself.', file=sys.stderr)
        raise
    return digest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('bundle', type=Path)
    parser.add_argument('--version-code', required=True, type=int)
    parser.add_argument('--version-name', required=True)
    parser.add_argument('--sha256', required=True, help='Checksum of the bundle as it was signed')
    args = parser.parse_args()
    token = os.environ['GOOGLE_PLAY_ACCESS_TOKEN'].strip()
    expect(token, 'Google gave no access token.')
    bundle = args.bundle.read_bytes()
    expect(hashlib.sha256(bundle).hexdigest() == args.sha256.lower(), 'This is not the bundle that was signed.')
    digest = release(google(token), bundle, args.version_code, args.version_name, os.environ.get('RELEASE_NOTES', '').strip())
    print(f'Google accepted {PACKAGE} {args.version_name}, build {args.version_code}, for the internal testers. '
          f'It usually reaches their phones within minutes. SHA-256 {digest}')


if __name__ == '__main__':
    try:
        main()
    except (KeyError, ValueError, OSError) as error:
        sys.exit(f'Google Play upload failed: {error}')
