# Installation Guide

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18 or higher)
- **Python** (v3.8 or higher)
- **npm** or **yarn**

## Installation Flow

```mermaid
sequenceDiagram
    participant User
    participant System
    participant Backend
    participant Frontend
    
    User->>System: Clone Repository
    System->>Backend: Install Python deps
    Backend-->>System: Dependencies installed
    System->>Frontend: Install Node modules
    Frontend-->>System: Dependencies installed
    User->>Backend: Start FastAPI server
    User->>Frontend: Start Vite dev server
    Frontend->>Backend: API Connection
    Backend-->>Frontend: Connected
    Frontend-->>User: Application Ready
```

## Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Create and activate virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Start the server:
   ```bash
   python main.py
   ```

## Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start development server:
   ```bash
   npm run dev
   ```

## Verification

Access the application at `http://localhost:8080`

You should see the markdown reader interface with:
- ✅ File tree on the left
- ✅ Preview pane (reader mode by default)
- ✅ Edit button in the header

## Troubleshooting

### Port Already in Use

If port 8080 or 8000 is already in use:

**Backend:**
```python
# In main.py, change the port
uvicorn.run(app, host="0.0.0.0", port=8001)
```

**Frontend:**
```javascript
// In vite.config.js
export default {
  server: {
    port: 3000
  }
}
```

### Dependencies Failed to Install

Make sure you're using the correct versions:
```bash
# Check versions
python --version
node --version
npm --version
```
