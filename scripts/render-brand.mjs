import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
fs.copyFileSync(path.join(root, 'assets', 'logo-concept.png'), path.join(root, 'assets', 'brand-mark.png'));
console.log('Marca original copiada para assets/brand-mark.png');
