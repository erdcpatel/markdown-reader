# Mermaid Diagrams Guide

Markdown Reader Pro includes full support for Mermaid diagrams. This guide shows you all the available diagram types.

## 1. Flowcharts

Perfect for showing processes and decision flows:

```mermaid
flowchart TD
    Start([Start Writing]) --> Check{Is it markdown?}
    Check -->|Yes| Write[Write Content]
    Check -->|No| Convert[Convert to MD]
    Convert --> Write
    Write --> Diagram{Need diagrams?}
    Diagram -->|Yes| Mermaid[Add Mermaid]
    Diagram -->|No| Save[Save File]
    Mermaid --> Save
    Save --> End([Done!])
    
    style Start fill:#00aa88
    style End fill:#007acc
    style Mermaid fill:#ff6b6b
```

## 2. Sequence Diagrams

Great for API interactions and workflows:

```mermaid
sequenceDiagram
    actor User
    participant Frontend
    participant Backend
    participant FileSystem
    
    User->>Frontend: Click file
    activate Frontend
    Frontend->>Backend: GET /api/file?path=...
    activate Backend
    Backend->>FileSystem: Read file
    activate FileSystem
    FileSystem-->>Backend: File content
    deactivate FileSystem
    Backend-->>Frontend: JSON response
    deactivate Backend
    Frontend->>Frontend: Process markdown
    Frontend->>Frontend: Render Mermaid
    Frontend-->>User: Display content
    deactivate Frontend
```

## 3. Class Diagrams

Ideal for software architecture:

```mermaid
classDiagram
    class MarkdownReader {
        +String currentFile
        +Boolean editMode
        +openFile()
        +toggleEditMode()
        +saveFile()
    }
    
    class FileTree {
        +Array items
        +expandFolder()
        +selectFile()
    }
    
    class Editor {
        +String content
        +Boolean isDirty
        +onChange()
        +save()
    }
    
    class Preview {
        +String markdown
        +render()
        +renderMermaid()
    }
    
    MarkdownReader --> FileTree
    MarkdownReader --> Editor
    MarkdownReader --> Preview
    Editor --> Preview: updates
```

## 4. State Diagrams

Perfect for UI state management:

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Loading: User selects file
    Loading --> ReaderMode: Content loaded
    Loading --> Error: Load failed
    
    ReaderMode --> EditMode: Click Edit
    EditMode --> ReaderMode: Click Preview
    
    EditMode --> Saving: Click Save
    Saving --> EditMode: Save complete
    Saving --> Error: Save failed
    
    Error --> Idle: Dismiss error
    ReaderMode --> Idle: Close file
    EditMode --> Idle: Close file
```

## 5. Entity Relationship Diagrams

Useful for database design:

```mermaid
erDiagram
    USER ||--o{ FILE : creates
    USER ||--o{ FOLDER : owns
    FOLDER ||--o{ FILE : contains
    FOLDER ||--o{ FOLDER : "has child"
    FILE ||--|| CONTENT : has
    
    USER {
        string id PK
        string name
        string email
    }
    
    FOLDER {
        string id PK
        string name
        string path
        string parent_id FK
    }
    
    FILE {
        string id PK
        string name
        string path
        string folder_id FK
        datetime modified
    }
    
    CONTENT {
        string id PK
        string file_id FK
        text markdown
    }
```

## 6. Gantt Charts

Great for project planning:

```mermaid
gantt
    title Markdown Reader Development
    dateFormat YYYY-MM-DD
    section Phase 1
    Backend Setup           :done, 2025-01-01, 3d
    Frontend Setup          :done, 2025-01-04, 3d
    section Phase 2
    Core Features          :done, 2025-01-07, 7d
    Mermaid Integration    :done, 2025-01-14, 5d
    section Phase 3
    UI/UX Enhancement      :active, 2025-01-19, 5d
    Testing                :2025-01-24, 3d
    section Phase 4
    Documentation          :2025-01-27, 4d
    Release                : milestone, 2025-01-31, 0d
```

## 7. Pie Charts

Useful for showing distributions:

```mermaid
pie title Feature Usage Distribution
    "Reader Mode" : 45
    "Edit Mode" : 30
    "File Navigation" : 15
    "Save/Export" : 10
```

## 8. Git Graphs

Perfect for version control visualization:

```mermaid
gitGraph
    commit id: "Initial commit"
    commit id: "Add backend"
    branch develop
    checkout develop
    commit id: "Add frontend"
    commit id: "Add Monaco editor"
    checkout main
    merge develop tag: "v1.0"
    branch features/mermaid
    checkout features/mermaid
    commit id: "Add Mermaid support"
    commit id: "Add all diagram types"
    checkout main
    merge features/mermaid tag: "v2.0"
```

## Tips for Better Diagrams

1. **Keep it Simple** - Don't try to show everything in one diagram
2. **Use Colors** - Apply custom styles for better visual hierarchy
3. **Add Labels** - Make connections clear with descriptive text
4. **Consistent Direction** - Stick to one flow direction when possible
5. **Test Rendering** - Preview your diagrams as you build them

## Custom Styling

You can customize diagram appearance:

```mermaid
graph LR
    A[Custom Styling] --> B[Colors]
    A --> C[Fonts]
    A --> D[Shapes]
    
    style A fill:#ff6b6b,stroke:#333,stroke-width:4px
    style B fill:#4ecdc4,stroke:#333,stroke-width:2px
    style C fill:#45b7d1,stroke:#333,stroke-width:2px
    style D fill:#96ceb4,stroke:#333,stroke-width:2px
```

---

For more information, visit the [Official Mermaid Documentation](https://mermaid.js.org/).
