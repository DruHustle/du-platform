#!/usr/bin/env python3
"""Exercise the Google Play upload against a stand-in for Google."""
import contextlib
import hashlib
import http.server
import importlib.util
import io
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import threading
import unittest
from unittest import mock

HELPER = Path(__file__).resolve().with_name('upload-play-test.py')
spec = importlib.util.spec_from_file_location('upload_play_test', HELPER)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

BUNDLE = b'signed bundle'
DIGEST = hashlib.sha256(BUNDLE).hexdigest()
EDITS = '/androidpublisher/v3/applications/com.diasporaunlocked.app/edits'


class Google:
    """Remember every request and answer like Google Play, except where a test says otherwise."""

    def __init__(self, **answers):
        self.answers = {
            'open': {'id': 'edit 1'},
            'tracks': {'tracks': [{'track': 'production'}, {'track': 'internal', 'releases': [{'versionCodes': ['2']}]}]},
            'bundle': {'versionCode': 3, 'sha256': DIGEST},
            **answers,
        }
        self.sent = []

    def __call__(self, method, path, body=None):
        self.sent.append((method, path, body))
        step = {'/tracks': 'tracks', '/tracks/internal': 'save', ':validate': 'validate'}.get(path.removeprefix(EDITS + '/edit%201'))
        if path == EDITS:
            step = 'open'
        elif path.startswith('/upload'):
            step = 'bundle'
        elif ':commit' in path:
            step = 'commit'
        elif method == 'DELETE':
            step = 'remove'
        answer = self.answers.get(step, body or {})
        if isinstance(answer, Exception):
            raise answer
        return answer

    def steps(self):
        return [f"{method} {path.replace(EDITS, '')}" for method, path, _ in self.sent]


class Release(unittest.TestCase):
    def release(self, google, notes=''):
        return module.release(google, BUNDLE, 3, '1.0.1', notes)

    def fails(self, message, error=ValueError, **answers):
        google = Google(**answers)
        with self.assertRaisesRegex(error, message):
            self.release(google)
        return google.steps()

    def test_releases_to_internal_testers_only(self):
        google = Google()
        self.assertEqual(self.release(google, 'New look.'), DIGEST)
        self.assertEqual(google.steps(), [
            'POST ', 'GET /edit%201/tracks', 'POST /upload/edit%201/bundles?uploadType=media',
            'PUT /edit%201/tracks/internal', 'POST /edit%201:validate',
            'POST /edit%201:commit?changesInReviewBehavior=ERROR_IF_IN_REVIEW'])
        self.assertEqual(google.sent[2][2], BUNDLE)
        self.assertEqual(google.sent[3][2], {'track': 'internal', 'releases': [{
            'name': '1.0.1 (3)', 'versionCodes': ['3'], 'status': 'completed',
            'releaseNotes': [{'language': 'en-US', 'text': 'New look.'}]}]})

    def test_leaves_out_empty_notes(self):
        google = Google()
        self.release(google)
        self.assertNotIn('releaseNotes', google.sent[3][2]['releases'][0])

    def test_stops_and_removes_the_edit_when_something_differs(self):
        cases = {
            'Set up internal testing': {'tracks': {'tracks': [{'track': 'production'}]}},
            'already has build 3': {'tracks': {'tracks': [{'track': 'internal', 'releases': [{'versionCodes': ['3']}]}]}},
            'already has build 9': {'tracks': {'tracks': [{'track': 'internal'}, {'track': 'beta', 'releases': [{'versionCodes': ['9']}]}]}},
            'a different bundle': {'bundle': {'versionCode': 3, 'sha256': '0' * 64}},
            'a different release': {'save': {'releases': [{'versionCodes': ['3'], 'status': 'draft'}]}},
            'not allowed': {'validate': module.Refused('not allowed')},
            'under review': {'commit': module.Refused('under review')},
        }
        for message, answers in cases.items():
            with self.subTest(message):
                steps = self.fails(message, **answers)
                self.assertEqual(steps[-1], 'DELETE /edit%201')
                self.assertEqual(any('commit' in step for step in steps), 'commit' in answers)

    def test_keeps_an_edit_whose_commit_got_no_answer(self):
        steps = self.fails('no answer', commit=ValueError('no answer'))
        self.assertIn('commit', steps[-1])

    def test_reports_the_first_problem_when_the_clean_up_fails_too(self):
        with contextlib.redirect_stderr(io.StringIO()) as output:
            self.fails('no access', tracks=module.Refused('no access'), remove=ValueError('no answer'))
        self.assertIn('Google discards it', output.getvalue())

    def test_refuses_long_notes_before_asking_google(self):
        google = Google()
        with self.assertRaisesRegex(ValueError, '500 characters'):
            self.release(google, 'x' * 501)
        self.assertEqual(google.sent, [])


class Requests(unittest.TestCase):
    """Send real requests to a small server on this computer."""

    def setUp(self):
        test = self
        test.answer, test.seen = (200, {}, b'{"id": "1"}'), []

        class Handler(http.server.BaseHTTPRequestHandler):
            def do_POST(self):
                test.seen.append((self.path, dict(self.headers), self.rfile.read(int(self.headers['Content-Length']))))
                code, headers, body = test.answer
                self.send_response(code)
                for name, value in {'Content-Length': len(body), **headers}.items():
                    self.send_header(name, str(value))
                self.end_headers()
                self.wfile.write(body)

            def log_message(self, *details):
                pass

        self.server = http.server.HTTPServer(('127.0.0.1', 0), Handler)
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.url = f'http://127.0.0.1:{self.server.server_port}'
        patch = mock.patch.object(module, 'API', self.url)
        patch.start()
        self.addCleanup(patch.stop)

    def post(self, body=None):
        return module.google('short-lived')('POST', '/x', body)

    def test_sends_json_files_and_empty_requests(self):
        for body, kind, content in (({'a': 1}, 'application/json', b'{"a": 1}'), (BUNDLE, 'application/octet-stream', BUNDLE),
                                    (None, 'application/json', b'')):
            with self.subTest(kind=kind):
                self.assertEqual(self.post(body), {'id': '1'})
                path, headers, received = self.seen[-1]
                self.assertEqual((path, headers['Content-Type'], received), ('/x', kind, content))
                self.assertEqual(headers['Authorization'], 'Bearer short-lived')

    def test_passes_on_why_google_refused(self):
        self.answer = 403, {}, json.dumps({'error': {'message': 'The caller\n has no permission'}}).encode()
        with self.assertRaisesRegex(module.Refused, r'HTTP 403\): The caller has no permission'):
            self.post()
        self.answer = 404, {}, b'<html>'
        with self.assertRaisesRegex(module.Refused, 'no reason given'):
            self.post()

    def test_never_calls_a_server_error_a_refusal(self):
        self.answer = 503, {}, b''
        with self.assertRaisesRegex(ValueError, 'Check this build in Play Console') as caught:
            self.post()
        self.assertNotIsInstance(caught.exception, module.Refused)

    def test_explains_an_answer_that_breaks_off(self):
        self.answer = 200, {'Content-Length': 400}, b'{"id"'
        with self.assertRaisesRegex(ValueError, 'Check this build in Play Console'):
            self.post()

    def test_does_not_send_the_token_to_another_address(self):
        self.answer = 302, {'Location': self.url + '/elsewhere'}, b''
        with self.assertRaises(ValueError):
            self.post()
        self.assertEqual([path for path, *_ in self.seen], ['/x'])


class Command(unittest.TestCase):
    def run_helper(self, digest, **env):
        with tempfile.TemporaryDirectory() as folder:
            bundle = Path(folder) / 'signed.aab'
            bundle.write_bytes(BUNDLE)
            return subprocess.run([sys.executable, HELPER, bundle, '--version-code', '3', '--version-name', '1.0.1', '--sha256', digest],
                                  text=True, capture_output=True, env={'PATH': os.environ['PATH'], **env})

    def test_needs_access_and_the_signed_bundle(self):
        for message, digest, env in (('GOOGLE_PLAY_ACCESS_TOKEN', DIGEST, {}), ('no access token', DIGEST, {'GOOGLE_PLAY_ACCESS_TOKEN': ' '}),
                                     ('not the bundle that was signed', '0' * 64, {'GOOGLE_PLAY_ACCESS_TOKEN': 'made-up'})):
            with self.subTest(message):
                result = self.run_helper(digest, **env)
                self.assertEqual(result.returncode, 1)
                self.assertIn(message, result.stderr)
                self.assertNotIn('made-up', result.stdout + result.stderr)


if __name__ == '__main__':
    unittest.main()
