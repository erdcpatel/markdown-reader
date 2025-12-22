# Markdown Reader

A professional, enterprise-grade markdown documentation viewer with live editing, Mermaid diagram support, and a beautiful user interface.

![Markdown Reader](https://img.shields.io/badge/version-2.1.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![React](https://img.shields.io/badge/React-19.2.0-61DAFB?logo=react)
![FastAPI](https://img.shields.io/badge/FastAPI-Latest-009688?logo=fastapi)

## ✨ Features

### 📖 **Reader Mode (Default)**
- **Full-width preview** for distraction-free reading
- Professional typography optimized for documentation
- Smooth scrolling and navigation
- Clean, modern design

### ✏️ **Edit Mode (On-Demand)**
- **Monaco Editor** with syntax highlighting
- **Live preview** with instant updates
- **Split-view** for simultaneous editing and preview
- Auto-save with dirty state indicators

### 📊 **Mermaid Diagram Support**
- Flowcharts, Sequence diagrams, Class diagrams
- State diagrams, ER diagrams, Gantt charts
- Pie charts, Git graphs, and more
- **Click-to-fullscreen** for detailed viewing

### 🖼️ **Image Fullscreen**
- Click any image to view fullscreen
- Keyboard shortcuts (ESC to close)
- Smooth transitions and overlays

### 🎨 **Professional UI/UX**
- **Collapsible sidebar** for maximum screen space
- **Tab management** with horizontal scrolling
- **Markdown-only filtering** in file tree
- Enterprise-grade design with gradients and shadows
- Smooth animations throughout

### 🗂️ **Smart Navigation**
- Nested folder support with expand/collapse
- Multiple tabs with auto-scroll to active
- Only shows `.md` files by default
- Fast file switching

## 🚀 Quick Start

### Prerequisites

- **Python 3.8+**
- **Node.js 16+** and npm
- Git (for cloning)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/erdcpatel/markdown-reader.git
   cd markdown-reader
   ```

2. **Backend Setup**
   ```bash
   cd backend
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```

3. **Frontend Setup**
   ```bash
   cd ../frontend
   npm install
   ```

### Running the Application

You need two terminal windows:

**Terminal 1 - Backend Server:**
```bash
cd backend
source venv/bin/activate  # On Windows: venv\Scripts\activate
python main.py
```
Server runs on `http://localhost:8000`

**Terminal 2 - Frontend Dev Server:**
```bash
cd frontend
npm run dev
```
Frontend runs on `http://localhost:8080`

**Open your browser**: Navigate to `http://localhost:8080`

### Optional: Full-text search and control scripts

- To enable the FTS5-backed full-text search (recommended for large doc sets) ensure your Python's SQLite has FTS5 enabled. If FTS5 isn't available the backend will automatically fall back to a simple file-scan search.

Start the backend with the search index enabled and point it at your markdown folder:

```bash
cd backend
export ENABLE_SEARCH=1
export MARKDOWN_ROOT=/path/to/markdown/root
uvicorn main:app --reload --port 8000
```

The search database will be created under `<MARKDOWN_ROOT>/.search_index/search.db`.

Use the provided control script on macOS or Linux to start/stop/status the backend and frontend (it prefers `backend/.venv/bin/uvicorn` when present):

```bash
bash scripts/control.sh start:backend
bash scripts/control.sh status:backend
bash scripts/control.sh stop:backend
```

On Windows use `scripts/control.ps1` from PowerShell.

## 📁 Project Structure

```
markdown-reader/
├── backend/
│   ├── main.py              # FastAPI server
│   ├── requirements.txt     # Python dependencies
│   ├── docs/               # Sample markdown documentation
│   │   ├── README.md
│   │   ├── getting-started/
│   │   ├── guides/
│   │   ├── architecture/
│   │   └── api/
│   └── venv/               # Python virtual environment (gitignored)
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx         # Main application component
│   │   ├── components/
│   │   │   ├── Sidebar.jsx    # File tree navigation
│   │   │   ├── TabBar.jsx     # Tab management
│   │   │   ├── Editor.jsx     # Monaco code editor
│   │   │   └── Preview.jsx    # Markdown preview with Mermaid
│   │   └── index.css       # Tailwind CSS configuration
│   ├── package.json
│   ├── vite.config.js
│   └── node_modules/       # NPM packages (gitignored)
│
├── README.md               # This file
├── LICENSE                 # MIT License
├── CONTRIBUTING.md         # Contribution guidelines
└── .gitignore             # Git ignore rules
```

## 🎯 Usage

### Basic Workflow

1. **Browse Files**: Use the sidebar to navigate your markdown files
2. **Read Documents**: Files open in Reader Mode (full-width preview)
3. **Edit Content**: Click "Edit" button to enter split-view mode
4. **Save Changes**: Click "Save" when ready (asterisk shows unsaved changes)
5. **View Images**: Click any image or Mermaid diagram for fullscreen view

### Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `ESC` | Close fullscreen image/diagram |
| Mouse Wheel | Scroll tabs horizontally |

### Sidebar Features

- **Collapse**: Click X button to hide sidebar for full-width reading
- **Expand**: Click ☰ menu button to restore sidebar
- **Filter**: Only markdown files shown by default

### Tab Management

- Open multiple files simultaneously
- Horizontal scrolling for many tabs
- Auto-scroll to active tab
- Close tabs individually

## 🛠️ Technology Stack

### Frontend
- **React 19.2.0** - UI framework
- **Vite 7.2.4** - Build tool and dev server
- **Monaco Editor 4.7.0** - Code editor (VS Code's editor)
- **Mermaid.js 10.x** - Diagram rendering
- **React Markdown** - Markdown parsing and rendering
- **Tailwind CSS 3.x** - Utility-first CSS
- **Lucide React** - Icon library
- **React Resizable Panels** - Resizable split views

### Backend
- **FastAPI** - Modern Python web framework
- **Uvicorn** - ASGI server
- **Python 3.8+** - Programming language

## 📸 Screenshots

### Reader Mode with Collapsible Sidebar
Beautiful, distraction-free reading experience with professional typography.

### Edit Mode with Live Preview
Split-view editing with Monaco editor and instant preview updates.

### Mermaid Diagrams
Full support for all Mermaid diagram types with click-to-fullscreen.

### Tab Management
Smooth horizontal scrolling for managing multiple open documents.

## 🤝 Contributing

We welcome contributions! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for details on:
- Code of conduct
- Development workflow
- Pull request process
- Coding standards

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🐛 Known Issues

- None currently reported

## 🗺️ Roadmap

Future enhancements being considered:
- [ ] Dark mode toggle
- [ ] Full-text search across all markdown files
- [ ] Export to PDF/HTML
- [ ] Keyboard shortcuts for power users
- [ ] Recent files quick access
- [ ] Custom themes

## 💡 Acknowledgments

- Built with [React](https://react.dev/)
- Powered by [FastAPI](https://fastapi.tiangolo.com/)
- Diagrams by [Mermaid](https://mermaid.js.org/)
- Editor by [Monaco Editor](https://microsoft.github.io/monaco-editor/)

## 📧 Contact

- **Repository**: [https://github.com/erdcpatel/markdown-reader](https://github.com/erdcpatel/markdown-reader)
- **Issues**: [https://github.com/erdcpatel/markdown-reader/issues](https://github.com/erdcpatel/markdown-reader/issues)

## ⭐ Star History

If you find this project useful, please consider giving it a star on GitHub!

---

**Made with ❤️ for the documentation community**
