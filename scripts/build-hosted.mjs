import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const docs = path.join(root, 'docs');
fs.mkdirSync(path.join(docs, 'beta'), { recursive: true });
await build({ entryPoints: [path.join(root, 'hosted/client.js')], outfile: path.join(docs, 'hosted.js'), bundle: true, minify: true, format: 'iife', platform: 'browser', target: 'es2022' });
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="robots" content="noindex,nofollow">').replace('href="/styles.css"', 'href="../styles.css"').replace('href="/premium.css"', 'href="../premium.css"').replace('src="/app.js"', 'src="../hosted.js"></script><script src="../app.js"');
fs.writeFileSync(path.join(docs, 'beta/index.html'), html);
console.log('Cliente hospedado gerado em docs/beta/');
