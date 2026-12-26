"""Compatibility shim delegating to `src/markdesk/watcher.py`."""

import os
import sys

_SRC_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "src"))
if _SRC_DIR not in sys.path:
    sys.path.insert(0, _SRC_DIR)

from markdesk.watcher import *  # noqa: F401, F403, E402
