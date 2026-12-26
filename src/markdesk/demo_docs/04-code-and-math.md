# Code Blocks & Math

MarkDesk includes syntax highlighting (`rehype-highlight`) with language headers and one-click **Copy** buttons, plus **KaTeX** LaTeX math rendering.

## Python

```python
from pathlib import Path

def count_markdown_files(root: Path) -> int:
    return sum(1 for p in root.rglob("*.md") if not p.name.startswith("."))

print(count_markdown_files(Path(".")))
```

## TypeScript / JavaScript

```typescript
interface SearchResult {
  path: string;
  name: string;
  line: number;
  heading?: string;
  snippet: string;
  score: number;
}
```

## Shell

```bash
pip install markdesk
markdesk --demo
markdesk --docs ~/notes --port 8765
```

## Inline & Block Math (KaTeX)

Inline equation: The quadratic formula is $x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$, and Euler's identity is $e^{i\pi} + 1 = 0$.

Block equation (BM25-style relevance intuition):

$$
\text{score}(D, Q) = \sum_{i=1}^{n} \text{IDF}(q_i) \cdot \frac{f(q_i, D) \cdot (k_1 + 1)}{f(q_i, D) + k_1 \cdot \left(1 - b + b \cdot \frac{|D|}{\text{avgdl}}\right)}
$$
