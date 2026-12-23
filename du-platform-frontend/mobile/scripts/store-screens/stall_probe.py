"""Temporary: record what the app and the Mac are doing while a check runs."""
from contextlib import contextmanager
from datetime import datetime, timezone
import os
import re
import subprocess
import threading


def capture(*args):
    try:
        return subprocess.run(args, capture_output=True, text=True, timeout=25).stdout
    except subprocess.TimeoutExpired:
        return ''


def thread_report(text):
    """Busy share and deepest frames of the main and JavaScript threads."""
    rows = []
    for block in re.split(r'(?m)^    (?=\d+ Thread_)', text)[1:]:
        lines = block.splitlines()
        head = lines[0]
        if 'JavaScript' not in head and 'main-thread' not in head:
            continue
        total = int(head.split()[0])
        body = []
        for line in lines[1:]:
            if not re.match(r'^\s+[+!:| ]*\d+ ', line):
                break
            body.append(line)
        waiting = sum(int(re.search(r'(\d+) ', line).group(1)) for line in body
                      if re.search(r'\d+ (mach_msg2_trap|__psynch_cvwait|__ulock_wait|semaphore_wait_trap)', line))
        busy = max(0, total - waiting)
        rows.append(f'{"JS" if "JavaScript" in head else "main"} busy {busy}/{total}')
        if busy > total * 0.6 or '__psynch' in ''.join(body) or '__ulock' in ''.join(body):
            rows += ['   ' + re.sub(r'\s+', ' ', line)[:170] for line in body[-14:]]
    return rows


def watch(stop):
    while not stop.wait(3):
        at = datetime.now(timezone.utc).strftime('%H:%M:%S')
        pid = capture('pgrep', '-f', 'DiasporaUnlocked.app/DiasporaUnlocked').split()
        top = [line for line in capture('ps', '-Aro', 'pcpu,pri,comm').splitlines()[1:8]]
        busiest = '; '.join(' '.join([row.split(None, 2)[0], row.split('/')[-1][:28]]) for row in top)
        print(f'PROBE {at} load {os.getloadavg()[0]:.1f} | {busiest}', flush=True)
        if pid:
            for row in thread_report(capture('sample', pid[-1], '1', '-mayDie', '-file', '/dev/stdout')):
                print(f'PROBE {at}   {row}', flush=True)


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
