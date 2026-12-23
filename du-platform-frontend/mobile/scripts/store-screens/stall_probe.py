"""Temporary: record what the app and the Mac are doing while a check runs."""
from contextlib import contextmanager
from datetime import datetime, timezone
import os
import subprocess
import threading


def capture(*args):
    try:
        return subprocess.run(args, capture_output=True, text=True, timeout=25).stdout
    except subprocess.TimeoutExpired:
        return ''


def requests(udid):
    """The simulator's own timing for each request the app made. Addresses are redacted by iOS."""
    try:
        lines = subprocess.run(['xcrun', 'simctl', 'spawn', udid, 'log', 'show', '--last', '4m', '--info', '--style',
            'compact', '--predicate', 'process == "DiasporaUnlocked" AND subsystem == "com.apple.CFNetwork"'],
            capture_output=True, text=True, timeout=180).stdout.splitlines()
    except subprocess.TimeoutExpired:
        lines = ['request log timed out']
    wanted = [line for line in lines if 'summary for task' in line or 'resuming' in line or 'error' in line.lower()]
    print(f'REQUESTS {len(lines)} lines, {len(wanted)} kept', flush=True)
    for line in wanted[-60:]:
        print('REQUEST ' + line[:900], flush=True)


def watch(stop):
    while not stop.wait(15):
        at = datetime.now(timezone.utc).strftime('%H:%M:%S')
        top = [line for line in capture('ps', '-Aro', 'pcpu,pri,comm').splitlines()[1:8]]
        busiest = '; '.join(' '.join([row.split(None, 2)[0], row.split('/')[-1][:28]]) for row in top)
        api = capture('curl', '-s', '-m', '20', '-o', '/dev/null', '-w', '%{http_code} %{time_total}s',
                      'https://www.diasporaunlocked.com/api/shop/products')
        print(f'PROBE {at} api {api} load {os.getloadavg()[0]:.1f} | {busiest}', flush=True)


@contextmanager
def probe():
    stop = threading.Event()
    worker = threading.Thread(target=watch, args=(stop,), daemon=True)
    worker.start()
    try:
        yield
    finally:
        stop.set()
        worker.join(40)
