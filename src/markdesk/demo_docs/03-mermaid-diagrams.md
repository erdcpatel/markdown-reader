# Mermaid Diagrams

Every Mermaid diagram in MarkDesk renders with **`securityLevel: 'strict'`**, syncs automatically with **Light / Dark mode**, and supports **Copy Source** + **click-to-fullscreen** viewing.

> [!TIP]
> Hover over any diagram below to copy its Mermaid source or open it fullscreen.

## Flowchart

```mermaid
flowchart LR
    A["Open Folder"] --> B["Watch .md Files"]
    B --> C["SQLite FTS5 Index"]
    C --> D["⌘K Instant Search"]
    C --> E["Live SSE Browser Sync"]
```

## Sequence Diagram

```mermaid
sequenceDiagram
    participant U as User
    participant UI as React UI
    participant API as FastAPI
    participant DB as FTS5 Index

    U->>UI: Press ⌘K & type "mermaid"
    UI->>API: GET /api/search?q=mermaid
    API->>DB: BM25 MATCH query
    DB-->>API: Ranked hits + lines
    API-->>UI: Plain-text snippets
    UI-->>U: Highlighted results
```

## State Diagram

```mermaid
stateDiagram-v2
    [*] --> ReaderMode
    ReaderMode --> EditMode: Press ⌘E
    EditMode --> Saved: Press ⌘S
    Saved --> ReaderMode: Click Preview
    ReaderMode --> [*]
```

## Entity-Relationship Diagram

```mermaid
erDiagram
    WORKSPACE ||--o{ DOCUMENT : contains
    DOCUMENT ||--o{ HEADING : outlines
    DOCUMENT }o--o{ DOCUMENT : links_to
```

## Safe Error Handling

Even if a diagram has invalid syntax, MarkDesk isolates the error cleanly so the header, search bar, and rest of the document stay completely intact:

```mermaid
flowchart LR
    A[Broken --> B{Syntax
```
