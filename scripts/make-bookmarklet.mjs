// Wraps the built preview script in a javascript: URL for a bookmark.
import { readFileSync, writeFileSync } from 'node:fs';

const code = readFileSync('dist-preview/aadm-preview.js', 'utf8');
writeFileSync(
  'dist-preview/bookmarklet.txt',
  'javascript:' + encodeURIComponent(`(()=>{${code}})()`),
);
console.info(`dist-preview/bookmarklet.txt written (${code.length} characters of script).`);
