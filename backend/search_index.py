"""Compatibility shim delegating to `src/markdesk/search_index.py`."""

import os
import sys

_SRC_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "src"))
if _SRC_DIR not in sys.path:
    sys.path.insert(0, _SRC_DIR)

from markdesk.search_index import *  # noqa: F401, F403, E402
