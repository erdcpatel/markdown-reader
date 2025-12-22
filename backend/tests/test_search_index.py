import os
import pytest


def create_file(path, content):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)


def test_build_and_search(tmp_path):
    # Arrange
    docs_root = tmp_path
    f1 = docs_root / "file1.md"
    f1.write_text("Hello world\nThis is a test file for search.", encoding='utf-8')
    f2 = docs_root / "note.md"
    f2.write_text("Nothing interesting here.", encoding='utf-8')

    # Act
    from search_index import create_index_for_docs_root
    si = create_index_for_docs_root(str(docs_root))
    if not si.available:
        pytest.skip("FTS5 not available in this Python build; skipping index tests.")

    ok = si.build_index(str(docs_root))
    assert ok is True

    results = si.search("hello")
    assert isinstance(results, list)
    assert any(r.get('name') == 'file1.md' for r in results)


def test_update_and_remove(tmp_path):
    docs_root = tmp_path
    p = docs_root / "update.md"
    p.write_text("Initial content.", encoding='utf-8')

    from search_index import create_index_for_docs_root
    si = create_index_for_docs_root(str(docs_root))
    if not si.available:
        pytest.skip("FTS5 not available in this Python build; skipping index tests.")

    assert si.build_index(str(docs_root)) is True

    # Update file content and index
    new_content = "UniqueTokenXYZ"
    with open(p, 'w', encoding='utf-8') as f:
        f.write(new_content)

    assert si.update_file(str(p), p.name, new_content) is True
    res = si.search('UniqueTokenXYZ')
    assert any(r.get('name') == 'update.md' for r in res)

    # Remove file from index
    assert si.remove_file(str(p)) is True
    res2 = si.search('UniqueTokenXYZ')
    # After remove, the file should not appear
    assert not any(r.get('name') == 'update.md' for r in res2)
