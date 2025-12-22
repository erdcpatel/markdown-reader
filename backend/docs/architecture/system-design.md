# System Architecture

## Overview

Markdown Reader Pro follows a clean client-server architecture with clear separation of concerns.

## High-Level Architecture

```mermaid
graph TB
    subgraph "Client Layer"
        UI[User Interface]
        Router[React Router]
        State[State Management]
    end
    
    subgraph "Presentation Layer"
        FileTree[File Tree Component]
        Editor[Monaco Editor]
        Preview[Markdown Preview]
        Mermaid[Mermaid Renderer]
    end
    
    subgraph "API Layer"
        REST[REST API Client]
        Cache[Response Cache]
    end
    
    subgraph "Server Layer"
        FastAPI[FastAPI Server]
        Middleware[CORS Middleware]
    end
    
    subgraph "Business Logic"
        FileService[File Service]
        TreeBuilder[Tree Builder]
    end
    
    subgraph "Data Layer"
        FS[File System]
    end
    
    UI --> Router
    Router --> State
    State --> FileTree
    State --> Editor
    State --> Preview
    Preview --> Mermaid
    
    FileTree --> REST
    Editor --> REST
    REST --> Cache
    Cache --> FastAPI
    
    FastAPI --> Middleware
    Middleware --> FileService
    Middleware --> TreeBuilder
    
    FileService --> FS
    TreeBuilder --> FS
```

## Component Details

### Frontend Architecture

```mermaid
classDiagram
    class App {
        +state: AppState
        +fetchTree()
        +openFile()
        +saveFile()
        +toggleEditMode()
    }
    
    class Sidebar {
        +data: TreeNode[]
        +onSelectFile()
        +renderTree()
    }
    
    class TabBar {
        +tabs: Tab[]
        +activeTabId: string
        +onTabClick()
        +onCloseTab()
    }
    
    class Editor {
        +value: string
        +language: string
        +onChange()
        +onSave()
    }
    
    class Preview {
        +content: string
        +renderMarkdown()
        +renderMermaid()
    }
    
    App --> Sidebar
    App --> TabBar
    App --> Editor
    App --> Preview
    TabBar --> App: tab changes
    Editor --> App: content changes
    Sidebar --> App: file selection
```

### Backend Architecture

```mermaid
classDiagram
    class FastAPIServer {
        +app: FastAPI
        +add_middleware()
        +get_tree()
        +read_file()
        +save_file()
    }
    
    class TreeBuilder {
        +get_directory_structure()
        +filter_markdown_only()
        +sort_entries()
    }
    
    class FileService {
        +read_file()
        +write_file()
        +validate_path()
    }
    
    class CORSMiddleware {
        +allow_origins: list
        +allow_methods: list
    }
    
    FastAPIServer --> CORSMiddleware
    FastAPIServer --> TreeBuilder
    FastAPIServer --> FileService
```

## Data Flow

### File Loading Sequence

```mermaid
sequenceDiagram
    participant User
    participant UI
    participant API
    participant Server
    participant FS
    
    User->>UI: Clicks file in tree
    UI->>API: GET /api/file?path=...
    API->>Server: HTTP Request
    Server->>FS: Read file content
    FS-->>Server: File bytes
    Server->>Server: Decode UTF-8
    Server-->>API: JSON {content: "..."}
    API->>UI: Update state
    UI->>UI: Process markdown
    UI->>UI: Render Mermaid
    UI-->>User: Display preview
```

### File Saving Sequence

```mermaid
sequenceDiagram
    participant User
    participant UI
    participant API
    participant Server
    participant FS
    
    User->>UI: Clicks Save (Ctrl+S)
    UI->>UI: Validate content
    UI->>API: POST /api/file {path, content}
    API->>Server: HTTP Request
    Server->>Server: Validate path
    Server->>FS: Write file
    FS-->>Server: Success/Error
    Server-->>API: Status response
    API->>UI: Update dirty flag
    UI-->>User: Show confirmation
```

## State Management

```mermaid
stateDiagram-v2
    [*] --> Initializing
    Initializing --> Loading: Fetch tree
    Loading --> Ready: Success
    Loading --> Error: Failure
    
    state Ready {
        [*] --> NoFileOpen
        NoFileOpen --> FileOpen: Select file
        FileOpen --> ReaderMode
        ReaderMode --> EditMode: Toggle edit
        EditMode --> ReaderMode: Toggle preview
        EditMode --> Saving: Save trigger
        Saving --> EditMode: Save complete
        FileOpen --> NoFileOpen: Close file
    }
    
    Error --> Initializing: Retry
    Ready --> [*]: Shutdown
```

## Technology Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| **Frontend** | React 19 | UI framework |
| | Monaco Editor | Code editing |
| | Mermaid.js | Diagram rendering |
| | Tailwind CSS | Styling |
| | Vite | Build tool |
| **Backend** | FastAPI | API framework |
| | Python 3.13 | Runtime |
| | Uvicorn | ASGI server |
| **Development** | ESLint | Code linting |
| | PostCSS | CSS processing |

## Security Considerations

```mermaid
graph TD
    A[User Request] --> B{Path Validation}
    B -->|Valid| C[CORS Check]
    B -->|Invalid| D[403 Forbidden]
    C -->|Allowed| E[File Operation]
    C -->|Denied| F[CORS Error]
    E --> G{Operation Type}
    G -->|Read| H[Read File]
    G -->|Write| I[Write File]
    H --> J[Return Content]
    I --> K[Return Success]
    
    style D fill:#ff6b6b
    style F fill:#ff6b6b
    style J fill:#00aa88
    style K fill:#00aa88
```

### Security Measures

1. **Path Sanitization** - Prevent directory traversal attacks
2. **CORS Configuration** - Control cross-origin access
3. **File Type Filtering** - Only serve markdown files
4. **Input Validation** - Validate all user inputs
5. **Error Handling** - Don't expose system details

## Performance Optimization

```mermaid
graph LR
    A[Performance] --> B[Frontend]
    A --> C[Backend]
    A --> D[Network]
    
    B --> B1[Code Splitting]
    B --> B2[Lazy Loading]
    B --> B3[Memoization]
    
    C --> C1[Async I/O]
    C --> C2[Response Caching]
    C --> C3[Tree Pruning]
    
    D --> D1[HTTP/2]
    D --> D2[Compression]
    D --> D3[Request Batching]
    
    style A fill:#007acc
```

---

This architecture ensures scalability, maintainability, and excellent performance for enterprise use.
