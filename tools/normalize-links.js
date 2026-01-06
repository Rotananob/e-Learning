const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const EXCLUDE_DIRS = ['.history', 'node_modules', '.firebase', 'backup-before-revert-2025-12-06_001'];

function shouldExclude(dir) {
  return EXCLUDE_DIRS.some(ex => dir.includes(path.join(ROOT, ex)));
}

function walk(dir, files=[]) {
  if (shouldExclude(dir)) return files;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      walk(full, files);
    } else if (e.isFile() && full.endsWith('.html')) {
      files.push(full);
    }
  }
  return files;
}

function normalizeHrefMatches(content) {
  // Match href="...html[?...]?[#...]" or href='...html...'
  // Skip absolute/external links (http(s):), mailto:, tel:, javascript:, anchors starting with #
  const regexDouble = /href\s*=\s*"(?!#|mailto:|tel:|javascript:|http:|https:)([^\"]*?)\.html(\?[^\"#]*)?(#[^\"]*)?"/gi;
  const regexSingle = /href\s*=\s*'(?!#|mailto:|tel:|javascript:|http:|https:)([^\']*?)\.html(\?[^\'#]*)?(#[^\']*)?'/gi;

  let replaced = content.replace(regexDouble, (m, p1, q, h) => {
    q = q || '';
    h = h || '';
    return `href="${p1}${q}${h}"`;
  });

  replaced = replaced.replace(regexSingle, (m, p1, q, h) => {
    q = q || '';
    h = h || '';
    return `href='${p1}${q}${h}'`;
  });

  return replaced;
}

function backupFile(file) {
  const bakDir = path.join(ROOT, '.bak_normalize_links');
  if (!fs.existsSync(bakDir)) fs.mkdirSync(bakDir);
  const rel = path.relative(ROOT, file).replace(/[\\/]/g, '_');
  const bakPath = path.join(bakDir, rel + '.bak');
  fs.copyFileSync(file, bakPath);
}

const files = walk(ROOT, []);
console.log('Found', files.length, 'HTML files');
let changed = 0;
for (const f of files) {
  const txt = fs.readFileSync(f, 'utf8');
  const out = normalizeHrefMatches(txt);
  if (out !== txt) {
    backupFile(f);
    fs.writeFileSync(f, out, 'utf8');
    changed++;
    console.log('Updated', path.relative(ROOT, f));
  }
}
console.log('Done. Files changed:', changed);
console.log('Backups stored in .bak_normalize_links');
