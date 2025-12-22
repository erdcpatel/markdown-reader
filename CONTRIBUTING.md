# Contributing to Markdown Reader

Thank you for considering contributing to Markdown Reader! This document provides guidelines and instructions for contributing.

## 🤝 Code of Conduct

By participating in this project, you agree to maintain a respectful and inclusive environment for everyone.

## 🚀 Getting Started

### Prerequisites

- Python 3.8 or higher
- Node.js 16 or higher
- Git
- A code editor (VS Code recommended)

### Development Setup

1. **Fork the repository** on GitHub

2. **Clone your fork**
   ```bash
   git clone https://github.com/YOUR_USERNAME/markdown-reader.git
   cd markdown-reader
   ```

3. **Add upstream remote**
   ```bash
   git remote add upstream https://github.com/erdcpatel/markdown-reader.git
   ```

4. **Set up backend**
   ```bash
   cd backend
   python -m venv venv
   source venv/bin/activate  # Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```

5. **Set up frontend**
   ```bash
   cd ../frontend
   npm install
   ```

## 🔄 Development Workflow

### 1. Create a Branch

Always create a new branch for your changes:
```bash
git checkout -b feature/your-feature-name
# or
git checkout -b fix/your-bug-fix
```

Branch naming conventions:
- `feature/` - New features
- `fix/` - Bug fixes
- `docs/` - Documentation updates
- `refactor/` - Code refactoring
- `test/` - Adding or updating tests

### 2. Make Your Changes

- Write clean, readable code
- Follow existing code style and conventions
- Comment complex logic
- Update documentation as needed

### 3. Test Your Changes

**Backend:**
```bash
cd backend
source venv/bin/activate
python main.py
```

**Frontend:**
```bash
cd frontend
npm run dev
```

Test thoroughly:
- [ ] Application starts without errors
- [ ] All existing features still work
- [ ] New features work as expected
- [ ] Responsive design is maintained
- [ ] No console errors

### 4. Commit Your Changes

Write clear, descriptive commit messages:
```bash
git add .
git commit -m "feat: add dark mode toggle"
```

Commit message format:
- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation changes
- `style:` - Code style changes (formatting, etc.)
- `refactor:` - Code refactoring
- `test:` - Adding tests
- `chore:` - Maintenance tasks

### 5. Push and Create Pull Request

```bash
git push origin feature/your-feature-name
```

Then create a Pull Request on GitHub with:
- Clear title describing the change
- Detailed description of what was changed and why
- Screenshots for UI changes
- Reference any related issues

## 📋 Pull Request Guidelines

### Before Submitting

- [ ] Code follows the project's style guidelines
- [ ] Changes have been tested locally
- [ ] Documentation has been updated if needed
- [ ] Commit messages are clear and descriptive
- [ ] No merge conflicts with main branch

### PR Description Template

```markdown
## Description
Brief description of the changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Documentation update
- [ ] Code refactoring
- [ ] Performance improvement

## Testing
Describe how you tested your changes

## Screenshots (if applicable)
Add screenshots for UI changes

## Checklist
- [ ] My code follows the style guidelines
- [ ] I have tested my changes
- [ ] I have updated the documentation
- [ ] My changes generate no new warnings
```

## 💻 Coding Standards

### JavaScript/React

- Use functional components with hooks
- Use meaningful variable and function names
- Keep components small and focused
- Use PropTypes or TypeScript for type checking
- Follow React best practices

Example:
```javascript
// Good
const FileItem = ({ item, onSelect }) => {
  const handleClick = () => {
    onSelect(item);
  };
  
  return <div onClick={handleClick}>{item.name}</div>;
};

// Avoid
const fi = ({ i, os }) => <div onClick={() => os(i)}>{i.n}</div>;
```

### Python

- Follow PEP 8 style guide
- Use type hints where applicable
- Write docstrings for functions and classes
- Keep functions focused and testable

Example:
```python
# Good
def get_directory_structure(rootdir: str) -> list:
    """
    Get the directory structure containing only markdown files.
    
    Args:
        rootdir: Root directory path
        
    Returns:
        List of file and directory dictionaries
    """
    # Implementation
    pass

# Avoid
def gds(r):
    # Implementation
    pass
```

### CSS/Styling

- Use Tailwind CSS utility classes
- Keep custom CSS minimal
- Maintain consistent spacing
- Use semantic class names for custom styles

## 🐛 Reporting Bugs

### Before Creating an Issue

- Check if the issue already exists
- Verify it's not a local configuration problem
- Try to reproduce with a minimal example

### Bug Report Template

```markdown
**Describe the bug**
A clear description of what the bug is

**To Reproduce**
Steps to reproduce the behavior:
1. Go to '...'
2. Click on '...'
3. See error

**Expected behavior**
What you expected to happen

**Screenshots**
If applicable, add screenshots

**Environment:**
- OS: [e.g., macOS 13.0]
- Browser: [e.g., Chrome 120]
- Python version: [e.g., 3.11]
- Node version: [e.g., 18.0]

**Additional context**
Any other relevant information
```

## 💡 Suggesting Features

### Feature Request Template

```markdown
**Is your feature request related to a problem?**
A clear description of the problem

**Describe the solution you'd like**
What you want to happen

**Describe alternatives you've considered**
Other solutions you've thought about

**Additional context**
Mockups, examples, or other context
```

## 📦 Project-Specific Guidelines

### Adding New Features

1. **Discuss first** - Open an issue to discuss significant changes
2. **Keep it focused** - One feature per PR
3. **Document** - Update README and inline comments
4. **Test** - Ensure it works across browsers

### Modifying the UI

1. **Maintain consistency** - Follow existing design patterns
2. **Responsive** - Test on different screen sizes
3. **Accessibility** - Ensure keyboard navigation works
4. **Performance** - Avoid unnecessary re-renders

### Backend Changes

1. **API compatibility** - Don't break existing endpoints
2. **Error handling** - Include proper error responses
3. **Documentation** - Update API docs if needed
4. **Security** - Consider security implications

## 🧪 Testing

### Manual Testing Checklist

- [ ] File tree navigation works
- [ ] Opening multiple files works
- [ ] Reader/Edit mode toggle works
- [ ] Save functionality works
- [ ] Mermaid diagrams render correctly
- [ ] Images open in fullscreen
- [ ] Sidebar collapse/expand works
- [ ] Tab scrolling works with many tabs
- [ ] No console errors

### Future: Automated Tests

We plan to add:
- Unit tests for components
- Integration tests for API
- End-to-end tests for workflows

## 📚 Resources

- [React Documentation](https://react.dev/)
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [Tailwind CSS Documentation](https://tailwindcss.com/)
- [Mermaid Documentation](https://mermaid.js.org/)

## 🎉 Recognition

Contributors will be:
- Listed in the repository
- Credited in release notes
- Appreciated in the community!

## ❓ Questions?

If you have questions:
1. Check existing issues and documentation
2. Ask in a new issue with the "question" label
3. Be patient and respectful

## 📄 License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

Thank you for contributing to Markdown Reader! 🚀
