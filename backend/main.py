"""Compatibility shim delegating to `src/markdesk/main.py`."""

import os
import sys

_SRC_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "src"))
if _SRC_DIR not in sys.path:
    sys.path.insert(0, _SRC_DIR)

from markdesk.main import *  # noqa: F401, F403, E402
from markdesk.main import app  # noqa: F401, E402

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8765)
