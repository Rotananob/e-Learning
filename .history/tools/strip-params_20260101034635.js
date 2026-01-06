const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const EXCLUDE_DIRS = ['.history', 'node_modules', '.firebase', 'backup-before-revert-2025-12-06_001', '.bak_normalize_links'];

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

function backupFile(file) {
  const bakDir = path.join(ROOT, '.bak_strip_params');
  if (!fs.existsSync(bakDir)) fs.mkdirSync(bakDir);
  const rel = path.relative(ROOT, file).replace(/[\\/]/g, '_');
  const bakPath = path.join(bakDir, rel + '.bak');
  fs.copyFileSync(file, bakPath);
}

function stripParamsFromHref(href) {
  // href is already the inside of quotes, may be like /path/page.html?x=1#hash
  // We only strip if path has no extension or extension === .html
  try {
    // If it looks like absolute URL with protocol, skip
    if (/^https?:\/\//i.test(href) || /^mailto:|^tel:|^javascript:/i.test(href) || href.startsWith('#')) return href;

    // split hash
    const hashIndex = href.indexOf('#');
    const hash = hashIndex >= 0 ? href.slice(hashIndex) : '';
    const beforeHash = hashIndex >= 0 ? href.slice(0, hashIndex) : href;

    // split query
    const qIndex = beforeHash.indexOf('?');
    const pathOnly = qIndex >= 0 ? beforeHash.slice(0, qIndex) : beforeHash;

    const ext = path.extname(pathOnly.split('/').pop() || '');
    if (ext === '' || ext.toLowerCase() === '.html') {
      // strip query
      return pathOnly + hash;
    }
    return href; // keep as-is for assets
  } catch (e) {
    return href;
  }
}

function processFile(file) {
  const content = fs.readFileSync(file, 'utf8');
  const regexDouble = /href\s*=\s*"(?!#|mailto:|tel:|javascript:|http:|https:)([^\"]*?)"/gi;
  const regexSingle = /href\s*=\s*'(?!#|mailto:|tel:|javascript:|http:|https:)([^\']*?)'/gi;

  let changed = false;
  const out1 = content.replace(regexDouble, (m, p1) => {
    const newHref = stripParamsFromHref(p1);
    if (newHref !== p1) changed = true;
    return `href="${newHref}"`;
  });

  const out2 = out1.replace(regexSingle, (m, p1) => {
    const newHref = stripParamsFromHref(p1);
    if (newHref !== p1) changed = true;
    return `href='${newHref}'`;
  });

  if (changed) {
    backupFile(file);
    fs.writeFileSync(file, out2, 'utf8');
  }
  return changed;
}

const files = walk(ROOT, []);
console.log('Found', files.length, 'HTML files');
let changedCount = 0;
for (const f of files) {
  try {
    if (processFile(f)) {
      console.log('Updated', path.relative(ROOT, f));
      changedCount++;
    }
  } catch (e) {
    console.error('Error processing', f, e.message);
  }
}
console.log('Done. Files changed:', changedCount);
console.log('Backups stored in .bak_strip_params');
