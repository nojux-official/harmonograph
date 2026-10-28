// Crawl the Vite dev module graph and report any module that fails to resolve.
const base = 'http://127.0.0.1:5199';
const seen = new Set();
const bad = [];

async function crawl(path, depth = 0) {
  if (seen.has(path) || depth > 8) return;
  seen.add(path);
  let r;
  try {
    r = await fetch(base + path);
  } catch (e) {
    bad.push(`${path} -> fetch failed (${e.message})`);
    return;
  }
  if (!r.ok) {
    bad.push(`${path} -> HTTP ${r.status}`);
    return;
  }
  const ct = r.headers.get('content-type') || '';
  if (!ct.includes('javascript') && !ct.includes('typescript') && !ct.includes('css') && !path.endsWith('.css')) {
    return; // html or binary — stop
  }
  const t = await r.text();
  const re = /(?:from\s*|import\s*\(\s*|import\s+)['"]([^'"]+)['"]/g;
  let m;
  while ((m = re.exec(t))) {
    const dep = m[1];
    if (dep.startsWith('.') || dep.startsWith('/')) {
      await crawl(dep, depth + 1);
    } else if (dep && !dep.startsWith('data:') && !dep.startsWith('node:')) {
      // bare specifier in dev is served via /node_modules/.vite/deps or direct — resolve via vite's import-analysis output; skip
    }
  }
  // also catch <link> / css url() imports
  const cssRe = /url\((['"]?)([^)'"]+)\1\)/g;
  let c;
  while ((c = cssRe.exec(t))) {
    const dep = c[2];
    if (dep.startsWith('/') || dep.startsWith('.')) await crawl(dep, depth + 1);
  }
}

await crawl('/index.html', 0);
await crawl('/src/main.ts', 0);
console.log(`visited ${seen.size} modules`);
if (bad.length) {
  console.log('BROKEN:');
  for (const b of bad) console.log('  ' + b);
  process.exitCode = 1;
} else {
  console.log('all resolved OK');
}
