# Quick Start Tutorial

Welcome! This tutorial will help you get started with Markdown Reader Pro in just 5 minutes.

## Step 1: Open a Markdown File

```mermaid
flowchart LR
    A[Launch App] --> B[Browse File Tree]
    B --> C[Click on .md file]
    C --> D[File Opens in Reader Mode]
    
    style D fill:#00aa88
```

Navigate the file tree on the left sidebar and click on any `.md` file to open it.

## Step 2: Read Your Content

By default, files open in **Reader Mode**:
- Full-width preview
- Clean, distraction-free reading
- Rendered Mermaid diagrams
- Professional typography

## Step 3: Edit When Needed

Click the **Edit** button in the header to switch to Edit Mode:

```mermaid
stateDiagram-v2
    [*] --> ReaderMode: File Opened
    ReaderMode --> EditMode: Click Edit
    EditMode --> ReaderMode: Click Preview
    
    state ReaderMode {
        [*] --> FullWidthPreview
        FullWidthPreview --> ScrollReading
    }
    
    state EditMode {
        [*] --> SplitView
        SplitView --> EditorOnLeft
        SplitView --> PreviewOnRight
        EditorOnLeft --> Type
        Type --> LiveUpdate
        LiveUpdate --> PreviewOnRight
    }
```

## Step 4: Make Changes

In Edit Mode:
1. The **Monaco Editor** appears on the left
2. The **Live Preview** stays on the right
3. Changes update instantly as you type
4. Use keyboard shortcuts (Ctrl+S to save)

## Step 5: Save Your Work

Click the **Save** button in the header or press `Ctrl+S` (Cmd+S on Mac).

## Navigation Tips

### Nested Folders

The file tree supports unlimited nesting:

```mermaid
graph TD
    A[docs/] --> B[getting-started/]
    A --> C[tutorials/]
    A --> D[guides/]
    
    B --> B1[installation.md]
    B --> B2[quick-start.md]
    
    C --> C1[basics/]
    C --> C2[advanced/]
    
    C1 --> C1A[tutorial-1.md]
    C2 --> C2A[advanced-features.md]
    
    D --> D1[best-practices.md]
    
    style A fill:#007acc
    style B fill:#00aa88
    style C fill:#00aa88
    style D fill:#00aa88
```

Click folder icons to expand/collapse them.

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+S` | Save file |
| `Ctrl+F` | Find in editor |
| `Ctrl+/` | Toggle comment |
| `Esc` | Return to Reader Mode |

## What's Next?

- Explore [Mermaid Diagrams Guide](../guides/mermaid-diagrams.md)
- Learn about [Best Practices](../guides/best-practices.md)
- Check out [Advanced Features](../tutorials/advanced-features.md)

---

**Congratulations!** 🎉 You're now ready to use Markdown Reader Pro effectively.
