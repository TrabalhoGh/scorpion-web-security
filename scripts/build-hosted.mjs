import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const docs = path.join(root, 'docs');
fs.mkdirSync(path.join(docs, 'beta'), { recursive: true });
await build({ entryPoints: [path.join(root, 'hosted/client.js')], outfile: path.join(docs, 'hosted.js'), bundle: true, minify: true, format: 'iife', platform: 'browser', target: 'es2022' });
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="robots" content="noindex,nofollow">').replace('href="/styles.css"', 'href="../styles.css"').replace('href="/premium.css?v=6"', 'href="../premium.css?v=6"').replaceAll('href="/brand-mark.png"', 'href="../brand-mark.png"').replaceAll('src="/brand-mark.png"', 'src="../brand-mark.png"').replace('<script src="/app.js" type="module"></script>', '<script>window.addEventListener(\'error\', e => { document.documentElement.dataset.betaError = e.message || \'Erro de script\'; });</script><script src="../hosted.js" onerror="document.documentElement.dataset.betaError = \'Falha ao carregar cliente\'"></script><script src="../app.js" type="module"></script>');
fs.writeFileSync(path.join(docs, 'beta/index.html'), html);
console.log('Cliente hospedado gerado em docs/beta/');
