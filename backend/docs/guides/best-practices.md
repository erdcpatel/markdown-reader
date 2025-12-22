# Best Practices

Guidelines for using Markdown Reader Pro effectively in professional environments.

## Content Organization

### Directory Structure

```mermaid
graph TD
    A[docs/] --> B[README.md]
    A --> C[getting-started/]
    A --> D[guides/]
    A --> E[tutorials/]
    A --> F[api/]
    A --> G[architecture/]
    
    C --> C1[installation.md]
    C --> C2[quick-start.md]
    
    D --> D1[best-practices.md]
    D --> D2[troubleshooting.md]
    
    E --> E1[basics/]
    E --> E2[advanced/]
    
    F --> F1[reference.md]
    F --> F2[examples.md]
    
    G --> G1[system-design.md]
    G --> G2[data-flow.md]
    
    style A fill:#007acc,color:#fff
```

**Key Principles:**
- Group related content in folders
- Use clear, descriptive names
- Keep hierarchy shallow (2-3 levels max)
- Place index/README at each level

### File Naming

✅ **Good Examples:**
- `getting-started.md`
- `api-reference.md`
- `troubleshooting-guide.md`

❌ **Avoid:**
- `doc1.md`
- `temp.md`
- `new-file-copy-2.md`

---

## Writing Guidelines

### Document Structure

Every markdown file should follow this template:

```markdown
# Title (H1 - Only One)

Brief introduction paragraph.

## Section 1 (H2)

Content here...

### Subsection 1.1 (H3)

Details...

## Section 2

More content...

---

**Related:** [Link to related doc](./related.md)
```

### Headings Hierarchy

```mermaid
graph TD
    H1[# H1 - Document Title] --> H2A[## H2 - Main Section]
    H1 --> H2B[## H2 - Another Section]
    H2A --> H3A[### H3 - Subsection]
    H2A --> H3B[### H3 - Another Subsection]
    H3A --> H4[#### H4 - Detail]
    
    style H1 fill:#007acc,color:#fff
    style H2A fill:#00aa88,color:#fff
    style H2B fill:#00aa88,color:#fff
```

**Rules:**
- Always start with H1
- Don't skip levels (H1 → H3)
- Use descriptive headings
- Keep them concise

---

## Mermaid Diagram Best Practices

### When to Use Each Type

```mermaid
flowchart TD
    Start{What to show?} --> Process[Process/Flow]
    Start --> Sequence[Interactions]
    Start --> Structure[Structure/Architecture]
    Start --> States[State Changes]
    Start --> Timeline[Timeline/Schedule]
    
    Process --> Flowchart[Use Flowchart]
    Sequence --> SeqDiag[Use Sequence Diagram]
    Structure --> Class[Use Class/ER Diagram]
    States --> State[Use State Diagram]
    Timeline --> Gantt[Use Gantt Chart]
    
    style Start fill:#007acc,color:#fff
    style Flowchart fill:#00aa88,color:#fff
    style SeqDiag fill:#00aa88,color:#fff
    style Class fill:#00aa88,color:#fff
    style State fill:#00aa88,color:#fff
    style Gantt fill:#00aa88,color:#fff
```

### Diagram Complexity

Keep diagrams focused and readable:

✅ **Good - Simple & Clear:**
```mermaid
graph LR
    A[Input] --> B[Process]
    B --> C[Output]
```

❌ **Avoid - Too Complex:**
- More than 15-20 nodes
- Multiple crossing connections
- Tiny font sizes
- Unclear flow direction

### Color Coding

Use consistent colors across documentation:

```mermaid
graph LR
    A[User Actions] --> B[System Process]
    B --> C[Success State]
    B --> D[Error State]
    
    style A fill:#007acc,color:#fff
    style B fill:#6c757d,color:#fff
    style C fill:#00aa88,color:#fff
    style D fill:#ff6b6b,color:#fff
```

**Color Scheme:**
- 🔵 Blue (`#007acc`) - User actions, primary
- ⚫ Gray (`#6c757d`) - System processes
- 🟢 Green (`#00aa88`) - Success, completion
- 🔴 Red (`#ff6b6b`) - Errors, warnings

---

## Editing Workflow

### Recommended Process

```mermaid
stateDiagram-v2
    [*] --> Planning
    Planning --> Drafting: Outline ready
    Drafting --> Reviewing: First draft complete
    Reviewing --> Revising: Feedback received
    Revising --> Reviewing: Changes made
    Reviewing --> Finalizing: Approved
    Finalizing --> Published
    Published --> [*]
    
    state Reviewing {
        [*] --> CheckStructure
        CheckStructure --> CheckGrammar
        CheckGrammar --> CheckDiagrams
        CheckDiagrams --> [*]
    }
```

**Steps:**
1. **Plan** - Outline structure and key points
2. **Draft** - Write content in Reader Mode
3. **Review** - Check for clarity and accuracy  
4. **Revise** - Make improvements in Edit Mode
5. **Finalize** - Polish and format
6. **Publish** - Save and share

---

## Performance Tips

### Large Documents

For documents over 1000 lines:

1. **Split into smaller files**
   ```mermaid
   graph TD
       Large[Large Doc 5000 lines] --> A[Part 1: 1000 lines]
       Large --> B[Part 2: 1000 lines]
       Large --> C[Part 3: 1000 lines]
       Large --> D[Part 4: 1000 lines]
       Large --> E[Part 5: 1000 lines]
   ```

2. **Use internal links**
   ```markdown
   See [Advanced Topics](./advanced.md#specific-section)
   ```

3. **Lazy-load diagrams**
   - Place complex diagrams in separate files
   - Link to them instead of embedding

### Many Diagrams

If you have 10+ diagrams in one file:

```mermaid
flowchart LR
    A[Many Diagrams] --> B{Performance Issue?}
    B -->|Yes| C[Split into multiple files]
    B -->|No| D[Keep as is]
    C --> E[Create diagram library]
    E --> F[Link from main docs]
```

---

## Team Collaboration

### File Locking

To avoid conflicts:

```mermaid
sequenceDiagram
    participant A as Team Member A
    participant B as Team Member B
    participant File
    
    A->>File: Open for editing
    Note over File: Locked by A
    B->>File: Attempt to open
    File-->>B: Warning: Being edited
    A->>File: Save changes
    Note over File: Unlocked
    B->>File: Now can edit
```

**Best Practice:** Use version control (Git) for team documentation.

### Review Process

```mermaid
graph TD
    A[Author writes] --> B[Create draft]
    B --> C[Request review]
    C --> D{Approved?}
    D -->|No| E[Revise]
    E --> C
    D -->|Yes| F[Merge to main]
    F --> G[Notify team]
    
    style D fill:#ffd700,color:#000
    style F fill:#00aa88,color:#fff
```

---

## Accessibility

### Screen Reader Friendly

1. **Use descriptive alt text** for diagrams
2. **Structured headings** for navigation
3. **Avoid ASCII art** - use Mermaid instead
4. **Descriptive link text**

✅ Good: `[Installation Guide](./install.md)`  
❌ Avoid: `[Click here](./install.md)`

### Color Blindness

When using colors in diagrams, also use:
- **Shapes** (circles, squares, triangles)
- **Patterns** (solid, dashed, dotted lines)
- **Labels** (don't rely on color alone)

```mermaid
graph LR
    A[Start] -->|Success| B[End]
    A -->|Error| C[Retry]
    
    style A fill:#007acc,stroke:#000,stroke-width:2px
    style B fill:#00aa88,stroke:#000,stroke-width:2px,stroke-dasharray: 5 5
    style C fill:#ff6b6b,stroke:#000,stroke-width:4px
```

---

## Version Control

### Commit Messages

Format: `type: brief description`

Examples:
- `docs: add API reference`
- `fix: correct installation steps`
- `update: refresh architecture diagram`

### Branching Strategy

```mermaid
gitGraph
    commit id: "main"
    branch docs/feature-x
    checkout docs/feature-x
    commit id: "draft"
    commit id: "review"
    checkout main
    merge docs/feature-x tag: "release"
    commit id: "published"
```

---

## Summary Checklist

Before publishing any documentation:

- [ ] Clear, descriptive title
- [ ] Logical heading hierarchy
- [ ] Diagrams are simple and clear
- [ ] No spelling/grammar errors
- [ ] Internal links work
- [ ] Accessible to all users
- [ ] Consistent formatting
- [ ] Reviewed by peer

**Remember:** Good documentation is an investment in your team's productivity! 🚀
