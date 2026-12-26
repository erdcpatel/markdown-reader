# Formatting, Callouts & Task Markers

MarkDesk supports standard **GitHub Flavored Markdown (GFM)** alongside extended task markers and GitHub-style callout blocks.

## GitHub-Style Callouts

> [!NOTE]
> **Note**: Useful background context that readers should know when skimming a document.

> [!TIP]
> **Tip**: Use relative links like `[Welcome](./01-welcome-tour.md)` to connect your notes together.

> [!IMPORTANT]
> **Important**: All file, CRUD, and asset endpoints enforce strict containment inside the active workspace folder.

> [!WARNING]
> **Warning**: Deleting a file from the sidebar removes it permanently from disk.

> [!CAUTION]
> **Caution**: Avoid pointing a workspace at massive unrelated repositories with tens of thousands of files.

## Extended Task List Markers

Beyond standard checkboxes, MarkDesk renders popular planning markers with clean icons:

- [x] Completed task (`- [x]`)
- [X] Completed task uppercase (`- [X]`)
- [ ] Open to-do item (`- [ ]`)
- [!] Important or urgent item (`- [!]`)
- [?] Question that needs review (`- [?]`)
- [/] Work currently in progress (`- [/]`)
- [-] Cancelled or skipped task (`- [-]`)

## GFM Tables

| Feature | Shortcut / Syntax | Notes |
|---|---|---|
| Command Palette | `⌘K` / `Ctrl+K` | BM25-ranked SQLite FTS5 search |
| Edit / Preview | `⌘E` / `Ctrl+E` | Toggle split-view Monaco editor |
| Save File | `⌘S` / `Ctrl+S` | Saves & updates FTS5 index immediately |
| Strikethrough | `~~old text~~` | Renders as ~~old text~~ |
| Inline Code | `` `markdesk --demo` `` | Renders with crisp mono pill |

## Blockquotes & Lists

> Good documentation lives right next to your work — plain Markdown, searchable locally, with zero vendor lock-in.

1. Keep notes organized in small folders.
2. Empty folders with no `.md` files are hidden automatically.
3. Link related notes together using relative `.md` paths.
