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


def watch(stop):
    while not stop.wait(10):
        at = datetime.now(timezone.utc).strftime('%H:%M:%S')
        top = [line for line in capture('ps', '-Aro', 'pcpu,pri,comm').splitlines()[1:8]]
        busiest = '; '.join(' '.join([row.split(None, 2)[0], row.split('/')[-1][:28]]) for row in top)
        print(f'PROBE {at} load {os.getloadavg()[0]:.1f} | {busiest}', flush=True)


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
