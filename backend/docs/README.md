# Welcome to Mar (Edited)kdown Reader Pro

A professional, enterprise-grade markdown reader with advanced diagram support and intuitive navigation.

## Key Features

- 🎨 **Professional UI/UX** - Clean, modern interface designed for productivity
- 📝 **Reader Mode** - Distraction-free reading experience
- ✏️ **Edit Mode** - Powerful Monaco editor for seamless editing  
- 📊 **Mermaid Diagrams** - Full support for flowcharts, sequences, and more
- 📁 **Smart Navigation** - Tree view with markdown-only filtering
- ⚡ **Live Preview** - See changes instantly as you type

## Quick Start

```mermaid
graph LR
    A[Open Markdown File] --> B[Reader Mode]
    B --> C{Need to Edit?}
    C -->|Yes| D[Click Edit Button]
    C -->|No| E[Continue Reading]
    D --> F[Edit Mode Active]
    F --> G[Save Changes]
    G --> B
```

## Documentation Structure

Explore the documentation in the sidebar:

- **Getting Started** - Installation and setup guides
- **Tutorials** - Step-by-step learning paths
- **Guides** - Best practices and how-tos
- **Architecture** - System design and diagrams
- **API** - Reference documentation

## System Architecture

```mermaid
graph TB
    subgraph "Frontend"
        A[React App] --> B[Monaco Editor]
        A --> C[Markdown Preview]
        A --> D[Mermaid Renderer]
    end
    
    subgraph "Backend"
        E[FastAPI Server]
        F[File System]
    end
    
    A -->|API Calls| E
    E -->|Read/Write| F
    
    style A fill:#007acc
    style E fill:#00aa88
```

---

**Version:** 2.0.0  
**Last Updated:** 2025-12-22
