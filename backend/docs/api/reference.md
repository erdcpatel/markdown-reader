# API Reference

Complete API documentation for Markdown Reader Pro backend.

## Base URL

```
http://localhost:8000/api
```

## Endpoints

### Get Directory Tree

Retrieves the directory structure with markdown files only.

```http
GET /api/tree?path={directory_path}
```

#### Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `path` | string | No | Root directory path. Defaults to current directory `.` |

#### Response

```json
[
  {
    "name": "docs",
    "path": "/absolute/path/to/docs",
    "type": "directory",
    "children": [
      {
        "name": "README.md",
        "path": "/absolute/path/to/docs/README.md",
        "type": "file"
      }
    ]
  }
]
```

#### Flow Diagram

```mermaid
sequenceDiagram
    Client->>+Server: GET /api/tree
    Server->>+FileSystem: Scan directory
    FileSystem-->>-Server: All entries
    Server->>Server: Filter .md files only
    Server->>Server: Build tree structure
    Server-->>-Client: JSON tree
```

---

### Read File

Reads the content of a markdown file.

```http
GET /api/file?path={file_path}
```

#### Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `path` | string | Yes | Absolute path to the markdown file |

#### Response

```json
{
  "content": "# Markdown content here..."
}
```

#### Error Responses

| Status Code | Meaning |
|-------------|---------|
| 404 | File not found |
| 500 | Server error (permissions, encoding issues) |

---

### Save File

Writes content to a markdown file.

```http
POST /api/file
Content-Type: application/json
```

#### Request Body

```json
{
  "path": "/absolute/path/to/file.md",
  "content": "# Updated markdown content"
}
```

#### Response

```json
{
  "status": "success"
}
```

#### State Diagram

```mermaid
stateDiagram-v2
    [*] --> Validating
    Validating --> Writing: Path valid
    Validating --> Error: Invalid path
    Writing --> Success: Write OK
    Writing --> Error: Write failed
    Success --> [*]
    Error --> [*]
```

---

## Data Models

### TreeNode

```mermaid
classDiagram
    class TreeNode {
        +string name
        +string path
        +string type
        +TreeNode[] children
    }
    
    class FileNode {
        +string name
        +string path
        +string type = "file"
    }
    
    class DirectoryNode {
        +string name
        +string path
        +string type = "directory"
        +TreeNode[] children
    }
    
    TreeNode <|-- FileNode
    TreeNode <|-- DirectoryNode
    DirectoryNode --> TreeNode: contains
```

### FileContent

```typescript
interface FileContent {
  path: string;      // Absolute path to file
  content: string;   // UTF-8 encoded content
}
```

---

## Error Handling

### Error Response Format

```json
{
  "detail": "Error message here"
}
```

### Common Errors

```mermaid
graph TD
    A[API Request] --> B{Valid Request?}
    B -->|No| C[400 Bad Request]
    B -->|Yes| D{Authentication?}
    D -->|No| E[401 Unauthorized]
    D -->|Yes| F{Resource Exists?}
    F -->|No| G[404 Not Found]
    F -->|Yes| H{Has Permission?}
    H -->|No| I[403 Forbidden]
    H -->|Yes| J{Operation Success?}
    J -->|No| K[500 Internal Error]
    J -->|Yes| L[200 OK]
    
    style C fill:#ff6b6b
    style E fill:#ff6b6b
    style G fill:#ff6b6b
    style I fill:#ff6b6b
    style K fill:#ff6b6b
    style L fill:#00aa88
```

---

## Rate Limiting

Currently, there are no rate limits. For production use, consider implementing:

```mermaid
graph LR
    A[Request] --> B{Check Rate}
    B -->|Under Limit| C[Process Request]
    B -->|Over Limit| D[429 Too Many Requests]
    C --> E[Increment Counter]
    E --> F[Return Response]
    
    style D fill:#ff6b6b
    style F fill:#00aa88
```

---

## CORS Configuration

The API allows all origins for development:

```python
allow_origins=["*"]
allow_credentials=True
allow_methods=["*"]
allow_headers=["*"]
```

**Note:** In production, restrict `allow_origins` to specific domains.

---

## Path Handling (Cross-Platform)

The API normalizes paths for cross-platform compatibility:

- **Windows:** `C:\Users\docs\file.md`
- **Unix/Mac:** `/Users/docs/file.md`

```mermaid
flowchart TD
    A[Raw Path Input] --> B{OS Type?}
    B -->|Windows| C[Normalize backslashes]
    B -->|Unix/Mac| D[Normalize forward slashes]
    C --> E[os.path.abspath]
    D --> E
    E --> F[Return normalized path]
    
    style F fill:#00aa88
```

Both are handled automatically by Python's `os.path` module.
