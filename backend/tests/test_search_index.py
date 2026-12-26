import os
import pytest


def test_build_and_search(tmp_path):
    docs_root = tmp_path
    f1 = docs_root / "file1.md"
    f1.write_text("# Greeting\n\nHello world\nThis is a test file for search.", encoding="utf-8")
    f2 = docs_root / "note.md"
    f2.write_text("Nothing interesting here.", encoding="utf-8")

    from search_index import create_index_for_docs_root

    si = create_index_for_docs_root(str(docs_root))
    if not si.available:
        pytest.skip("FTS5 not available in this Python build; skipping index tests.")

    ok = si.build_index(str(docs_root))
    assert ok is True

    results = si.search("hello")
    assert isinstance(results, list)
    match = next((r for r in results if r.get("name") == "file1.md"), None)
    assert match is not None
    assert match["line"] == 3
    assert match["heading"] == "Greeting"
    assert "<b>" not in match["snippet"]
    assert "hello" in match["highlights"]
    assert match["source"] == "fts5"


def test_update_and_remove(tmp_path):
    docs_root = tmp_path
    p = docs_root / "update.md"
    p.write_text("Initial content.", encoding="utf-8")

    from search_index import create_index_for_docs_root

    si = create_index_for_docs_root(str(docs_root))
    if not si.available:
        pytest.skip("FTS5 not available in this Python build; skipping index tests.")

    assert si.build_index(str(docs_root)) is True

    new_content = "UniqueTokenXYZ"
    p.write_text(new_content, encoding="utf-8")

    assert si.update_file(str(p), p.name, new_content) is True
    res = si.search("UniqueTokenXYZ")
    assert any(r.get("name") == "update.md" for r in res)

    assert si.remove_file(str(p)) is True
    res2 = si.search("UniqueTokenXYZ")
    assert not any(r.get("name") == "update.md" for r in res2)


def test_special_characters_and_prefix_search(tmp_path):
    docs_root = tmp_path
    f = docs_root / "guide.md"
    f.write_text("# Mermaid Diagrams\n\nUse `flowchart TD` for C++ architecture.", encoding="utf-8")

    from search_index import create_index_for_docs_root

    si = create_index_for_docs_root(str(docs_root))
    if not si.available:
        pytest.skip("FTS5 not available in this Python build; skipping index tests.")

    assert si.build_index(str(docs_root)) is True

    # Prefix matching
    assert any(r["name"] == "guide.md" for r in si.search("merm"))
    # Punctuation should not trigger FTS5 syntax errors
    assert any(r["name"] == "guide.md" for r in si.search("flowchart: TD"))


def test_watcher_auto_sync(tmp_path):
    import time

    from search_index import create_index_for_docs_root
    from watcher import WATCHDOG_AVAILABLE, MarkdownWatcher

    if not WATCHDOG_AVAILABLE:
        pytest.skip("watchdog not installed; skipping watcher test.")

    si = create_index_for_docs_root(str(tmp_path))
    if not si.available:
        pytest.skip("FTS5 not available; skipping watcher test.")

    assert si.build_index(str(tmp_path)) is True
    w = MarkdownWatcher(str(tmp_path), si, debounce_seconds=0.05)
    assert w.start() is True
    try:
        doc = tmp_path / "live_note.md"
        doc.write_text("# Live\n\nAutoWatchToken123", encoding="utf-8")
        # Wait briefly for watchdog + debounce
        for _ in range(25):
            if any(r["name"] == "live_note.md" for r in si.search("AutoWatchToken123")):
                break
            time.sleep(0.05)
        assert any(r["name"] == "live_note.md" for r in si.search("AutoWatchToken123"))

        # Delete should remove from index
        doc.unlink()
        for _ in range(25):
            if not any(r["name"] == "live_note.md" for r in si.search("AutoWatchToken123")):
                break
            time.sleep(0.05)
        assert not any(r["name"] == "live_note.md" for r in si.search("AutoWatchToken123"))
    finally:
        w.stop()


def test_demo_workspace_bundle():
    import shutil
    import sys
    from pathlib import Path

    src_dir = str(Path(__file__).resolve().parents[2] / "src")
    if src_dir not in sys.path:
        sys.path.insert(0, src_dir)

    from markdesk.cli import _prepare_demo_workspace

    demo_dir = _prepare_demo_workspace()
    try:
        demo_path = Path(demo_dir)
        md_files = list(demo_path.rglob("*.md"))
        assert len(md_files) >= 6
        assert (demo_path / "01-welcome-tour.md").is_file()
        assert (demo_path / "meetings" / "2026-12-sample-sync.md").is_file()
        assert (demo_path / "guides" / "search-and-shortcuts.md").is_file()
    finally:
        shutil.rmtree(demo_dir, ignore_errors=True)
