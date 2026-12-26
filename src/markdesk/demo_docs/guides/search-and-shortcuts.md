# Search, Workspaces & Shortcuts

MarkDesk gives you two distinct ways to find documents quickly:

## 1. Global Full-Text Search (`⌘K` / `Ctrl+K`)

- Searches **inside every `.md` file** using SQLite FTS5 with **BM25 ranking**.
- Supports prefix matching (try typing `merm` or `callo`).
- Displays the **nearest heading**, **line number**, and **highlighted match snippet**.
- Clicking a result opens the doc and pulses the matching section in place.
- Opening `⌘K` with an empty box shows your **Recent** files for instant jumping.

## 2. Sidebar Filename Filter (`Filter files...`)

- Located at the top of the left Explorer panel.
- Performs instant client-side filtering by **file or folder name** (zero API calls).
- Automatically expands matching parent folders so hits are immediately visible.

## 3. Multi-Folder Workspaces

Click the **folder icon** in the top-right header to:

- Click **Browse...** to pick any folder using native **Finder** (macOS) or modern **Explorer** (Windows).
- Search saved workspaces using **`Filter workspaces...`** (stores up to 50 in `localStorage`).
- Clean up old entries with individual **`×`** buttons or **`Clear inactive`**.

## 4. Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `⌘K` / `Ctrl+K` | Open global Command Palette & FTS5 search |
| `⌘E` / `Ctrl+E` | Toggle Reader / Edit mode |
| `⌘S` / `Ctrl+S` | Save current file (in Edit mode) |
| `↑` / `↓` / `↵` | Navigate & open Command Palette results |
| `ESC` | Close modal, popover, or fullscreen diagram |

> [!TIP]
> MarkDesk uses `watchdog` + Server-Sent Events (`/api/events`) so files edited outside the app (e.g., VS Code or `git pull`) refresh automatically in the browser.
