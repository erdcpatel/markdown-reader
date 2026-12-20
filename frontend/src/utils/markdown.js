/**
 * Flatten a nested directory tree into a list of markdown file entries.
 */
export function flattenFiles(nodes = []) {
  const files = [];
  const walk = (list) => {
    for (const node of list) {
      if (node.type === 'directory' && Array.isArray(node.children)) {
        walk(node.children);
      } else if (node.type === 'file') {
        files.push(node);
      }
    }
  };
  walk(nodes);
  return files;
}

/**
 * Normalize path separators to POSIX forward slashes (handles Windows `\` and macOS `/`).
 */
export function normalizePath(p = '') {
  return String(p).replace(/\\/g, '/');
}

/**
 * Resolve a relative markdown link (e.g. `../guides/best-practices.md#intro`)
 * against the current document's relative_path.
 * Returns `{ relativePath, hash }` or `null` if it's an external/non-md link.
 */
export function resolveMarkdownLink(href, currentRelativePath = '') {
  if (!href || /^(https?:|mailto:|tel:|data:|blob:|javascript:)/i.test(href)) {
    return null;
  }

  const hashIdx = href.indexOf('#');
  const rawPath = hashIdx >= 0 ? href.slice(0, hashIdx) : href;
  const hash = hashIdx >= 0 ? href.slice(hashIdx + 1) : '';

  if (!rawPath) {
    // Pure in-page anchor
    return { isAnchorOnly: true, hash };
  }

  if (!rawPath.toLowerCase().endsWith('.md')) {
    return null;
  }

  const normCurrent = normalizePath(currentRelativePath);
  const baseParts = normCurrent.includes('/')
    ? normCurrent.slice(0, normCurrent.lastIndexOf('/')).split('/').filter(Boolean)
    : [];

  const targetParts = normalizePath(rawPath).split('/').filter((s) => s && s !== '.');
  const stack = rawPath.startsWith('/') ? [] : [...baseParts];

  for (const part of targetParts) {
    if (part === '..') {
      if (stack.length > 0) stack.pop();
    } else {
      stack.push(part);
    }
  }

  return {
    isAnchorOnly: false,
    relativePath: stack.join('/'),
    hash,
  };
}

/**
 * Generate a URL-safe slug for a markdown heading.
 */
export function slugifyHeading(text = '') {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[`*_~]/g, '')
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

/**
 * Extract headings (h1-h3) from markdown content while ignoring fenced code blocks.
 */
export function extractHeadings(markdown = '') {
  const headings = [];
  const seen = new Map();
  const lines = String(markdown).split('\n');
  let inFence = false;

  for (const line of lines) {
    if (/^\s*```/.test(line) || /^\s*~~~/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    const match = line.match(/^(#{1,3})\s+(.+?)\s*$/);
    if (!match) continue;

    const level = match[1].length;
    const rawTitle = match[2].replace(/\s+#*$/, '').trim();
    const cleanTitle = rawTitle.replace(/[`*_~]/g, '');
    const baseId = slugifyHeading(cleanTitle) || 'section';
    const count = seen.get(baseId) || 0;
    seen.set(baseId, count + 1);
    const id = count === 0 ? baseId : `${baseId}-${count}`;

    headings.push({ id, text: cleanTitle, level });
  }

  return headings;
}

/**
 * Resolve a markdown image `src` to `/api/asset` if it's a local relative path.
 */
export function resolveImageSrc(src, fileRelativePath = '') {
  if (!src) return src;
  if (/^(https?:|data:|blob:|\/api\/)/i.test(src)) {
    return src;
  }
  const norm = normalizePath(fileRelativePath);
  const dir = norm.includes('/') ? norm.slice(0, norm.lastIndexOf('/')) : '';
  const cleanSrc = normalizePath(src).replace(/^\.\//, '');
  const combined = dir ? `${dir}/${cleanSrc}` : cleanSrc;
  return `/api/asset?path=${encodeURIComponent(combined)}`;
}
