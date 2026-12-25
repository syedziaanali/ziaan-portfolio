#!/usr/bin/env python3
"""Start the portfolio website with one command:  python run.py

Checks Node.js and npm, installs the project's packages the first time, starts
the development server, opens your browser, and stops everything on Ctrl+C.
Uses only Python's standard library (Python 3.8 or newer).

    python run.py            start the development server
    python run.py --static   serve the ready-made copy in dist/ (no Node.js needed)
"""
import functools
import http.server
import json
import os
import queue
import re
import shutil
import signal
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
WINDOWS = os.name == "nt"
START_TIMEOUT = 90  # seconds to wait for the server to answer
ANSI = re.compile(r"\x1b\[[0-9;?]*[A-Za-z]")
LOCAL_URL = re.compile(r"https?://(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?[^\s]*")


class LaunchError(Exception):
    """A problem worth explaining to the person, without a traceback."""


def say(tag, message):
    first, *rest = message.split("\n")
    print(f"[{tag:^5}] {first}", flush=True)
    for line in rest:
        print(f"        {line}", flush=True)


# ---------------------------------------------------------------- checks
def read_project():
    path = ROOT / "package.json"
    if not path.is_file():
        raise LaunchError(f"No package.json in {ROOT}\nKeep run.py in the main folder of the project, beside package.json.")
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError) as error:
        raise LaunchError(f"package.json could not be read: {error}")


def find_tool(name):
    # npm.cmd first on Windows: Python 3.12.0 can pick npm's Unix script, which Windows cannot run
    path = (shutil.which(name + ".cmd") if WINDOWS and name == "npm" else None) or shutil.which(name)
    if not path:
        label = "Node.js" if name == "node" else name
        hint = "\nOr run  python run.py --static  to view the ready-made copy without Node.js." if (ROOT / "dist" / "index.html").is_file() else ""
        raise LaunchError(f"{label} was not found on this computer.\n"
                          "Install the LTS version from https://nodejs.org (npm comes with it),\n"
                          "then close this terminal, open a new one, and run this again." + hint)
    try:
        done = subprocess.run([path, "--version"], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL, timeout=60)
    except (OSError, subprocess.TimeoutExpired) as error:
        raise LaunchError(f"{name} is installed but did not run: {error}")
    version = done.stdout.decode("utf-8", "replace").strip()
    if done.returncode:
        raise LaunchError(f"{name} is installed but reported an error:\n{version}")
    return path, version


def check_node_version(version, uses_vite):
    found = re.match(r"v?(\d+)\.(\d+)", version)
    if not (uses_vite and found):
        return
    major, minor = int(found[1]), int(found[2])
    if not ((major == 20 and minor >= 19) or (major == 22 and minor >= 12) or major > 22):  # what Vite 7 supports
        raise LaunchError(f"Node.js {version} is too old for this project. Vite needs 20.19+ or 22.12+.\n"
                          "Install the current LTS version from https://nodejs.org, then run this again.")


def pick_script(project):
    scripts = project.get("scripts") or {}
    for name in ("dev", "start"):
        if name in scripts:
            return name
    raise LaunchError('package.json has no "dev" or "start" script, so there is no server to start.')


def install_if_needed(npm, packages):
    modules = ROOT / "node_modules"
    # npm writes .package-lock.json last, so its absence also catches an interrupted install
    if (modules / ".package-lock.json").is_file() and all((modules / p / "package.json").is_file() for p in packages):
        say("OK", "Project packages are installed")
        return
    say("...", "Installing project packages. First run only, needs internet.")
    if subprocess.run([npm, "install"], cwd=str(ROOT)).returncode:
        raise LaunchError("npm install failed. The reason is in the lines above.\nCheck your internet connection, then run this again.")
    say("OK", "Project packages installed")


# ---------------------------------------------------------------- server
def start_server(npm, script):
    # Its own process group, so Ctrl+C reaches this script first and it can stop npm, Node and Vite together.
    own_group = {"creationflags": subprocess.CREATE_NEW_PROCESS_GROUP} if WINDOWS else {"start_new_session": True}
    return subprocess.Popen([npm, "run", script], cwd=str(ROOT), stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                            stderr=subprocess.STDOUT, text=True, encoding="utf-8", errors="replace", **own_group)


def relay_output(server, urls):
    """Show the server's output and pick out the address it chose."""
    for line in server.stdout:
        text = ANSI.sub("", line).rstrip()
        if text:
            print(f"        {text}", flush=True)
        match = LOCAL_URL.search(text)
        if match:
            urls.put(match[0])


def answers(url):
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))  # never send localhost through a proxy
    try:
        with opener.open(url, timeout=3) as reply:
            return reply.status < 400
    except (OSError, urllib.error.URLError):
        return False


def wait_until_ready(server, urls):
    url, deadline = None, time.monotonic() + START_TIMEOUT
    while time.monotonic() < deadline:
        if server.poll() is not None:
            time.sleep(0.3)  # let the last lines print
            raise LaunchError(f"The server stopped before it was ready (exit code {server.returncode}).\nThe reason is in the lines above.")
        try:
            url = url or urls.get(timeout=0.25)
        except queue.Empty:
            continue
        if answers(url):
            return url
        time.sleep(0.25)
    raise LaunchError(f"The server did not answer within {START_TIMEOUT} seconds.")


def stop_server(server):
    """Stop npm and everything it started."""
    if WINDOWS:
        if server.poll() is None:
            subprocess.run(["taskkill", "/PID", str(server.pid), "/T", "/F"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        server.wait(timeout=10)
        return

    def group_alive():
        server.poll()
        try:
            os.killpg(server.pid, 0)
            return True
        except (ProcessLookupError, PermissionError):
            return False

    for sig, patience in ((signal.SIGTERM, 5), (signal.SIGKILL, 3)):
        if not group_alive():
            return
        try:
            os.killpg(server.pid, sig)
        except (ProcessLookupError, PermissionError):
            return
        deadline = time.monotonic() + patience
        while group_alive() and time.monotonic() < deadline:
            time.sleep(0.05)


def open_browser(url):
    try:
        opened = webbrowser.open(url)
    except webbrowser.Error:
        opened = False
    say("OK", f"Website is running at {url}")
    if not opened:
        say("!", "Your browser did not open by itself. Paste the address above into it.")
    say("INFO", "Press Ctrl+C here to stop.")


def run_dev():
    project = read_project()
    packages = {**(project.get("dependencies") or {}), **(project.get("devDependencies") or {})}
    uses_vite, script = "vite" in packages, pick_script(project)
    say("OK", f"Project found: {project.get('name', ROOT.name)}{' (React + Vite)' if uses_vite and 'react' in packages else ''}")
    _, node_version = find_tool("node")
    check_node_version(node_version, uses_vite)
    npm, npm_version = find_tool("npm")
    say("OK", f"Node.js {node_version}, npm {npm_version}")
    install_if_needed(npm, packages)

    say("...", f"Starting the server: npm run {script}")
    server = start_server(npm, script)
    try:
        urls = queue.Queue()
        threading.Thread(target=relay_output, args=(server, urls), daemon=True).start()
        open_browser(wait_until_ready(server, urls))
        while server.poll() is None:
            time.sleep(0.3)
        raise LaunchError(f"The server stopped unexpectedly (exit code {server.returncode}).\nThe reason is in the lines above.")
    finally:
        restore = ignore_interrupts()
        say("...", "Stopping the server")
        stop_server(server)
        say("OK", "Server stopped")
        restore()


def run_static():
    folder = ROOT / "dist"
    if not (folder / "index.html").is_file():
        raise LaunchError("There is no dist/index.html to serve.")

    class Files(http.server.SimpleHTTPRequestHandler):
        # set here because some Windows registries label .js as plain text, which browsers refuse to run
        extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".css": "text/css"}

        def log_message(self, *args):
            pass

    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Files, directory=str(folder)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        say("INFO", "Serving the ready-made copy. Edits in src/ will not show here.")
        open_browser(f"http://127.0.0.1:{server.server_port}/")
        while True:
            time.sleep(0.5)
    finally:
        server.shutdown()
        server.server_close()
        say("OK", "Server stopped")


# ---------------------------------------------------------------- entry
def ignore_interrupts():
    """A second Ctrl+C must not cut the clean-up short."""
    before = signal.signal(signal.SIGINT, signal.SIG_IGN)
    return lambda: signal.signal(signal.SIGINT, before)


def interrupt(*_):
    raise KeyboardInterrupt


def main():
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(errors="replace")  # older Windows consoles lack some of Vite's symbols
    for name in ("SIGTERM", "SIGHUP"):  # closing the terminal also stops the server
        if hasattr(signal, name):
            signal.signal(getattr(signal, name), interrupt)
    options = sys.argv[1:]
    if options not in ([], ["--static"]):
        print(__doc__)
        return 0 if options in (["-h"], ["--help"]) else 2
    try:
        run_static() if options else run_dev()
    except KeyboardInterrupt:
        say("BYE", "Stopped.")
        return 0
    except LaunchError as error:
        say("ERROR", str(error))
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
