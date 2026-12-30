import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const docs = path.join(root, 'docs');
fs.mkdirSync(path.join(docs, 'app'), { recursive: true });
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const write = (file, value) => fs.writeFileSync(path.join(docs, file), value);
write('index.html', read('landing.html').replaceAll('href="/landing.css?v=2"', 'href="./landing.css?v=2"').replaceAll('href="/app"', 'href="./app/"').replaceAll('href="/demo.mp4"', 'href="./demo.mp4"').replaceAll('src="/demo.mp4"', 'src="./demo.mp4"').replaceAll('poster="/demo-poster.png"', 'poster="./demo-poster.png"').replaceAll('href="/brand-mark.png"', 'href="./brand-mark.png"').replaceAll('src="/brand-mark.png"', 'src="./brand-mark.png"').replaceAll('href="/"', 'href="./"'));
write('app/index.html', read('index.html').replace('src="/app.js"', 'src="../demo-data.js"></script><script src="../app.js"').replace('href="/styles.css"', 'href="../styles.css"').replace('href="/premium.css?v=4"', 'href="../premium.css?v=4"').replaceAll('href="/brand-mark.png"', 'href="../brand-mark.png"').replaceAll('src="/brand-mark.png"', 'src="../brand-mark.png"'));
write('landing.css', read('landing.css'));
write('styles.css', read('styles.css'));
write('premium.css', read('premium.css'));
fs.copyFileSync(path.join(root, 'assets', 'brand-mark.png'), path.join(docs, 'brand-mark.png'));
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://trabalhogh.github.io/scorpion-web-security/</loc></url><url><loc>https://trabalhogh.github.io/scorpion-web-security/app/</loc></url></urlset>\n');
fs.copyFileSync(path.join(root, 'demo-video', 'scorpion-demo.mp4'), path.join(docs, 'demo.mp4'));
fs.copyFileSync(path.join(root, 'demo-video', 'frames', '01-overview.png'), path.join(docs, 'demo-poster.png'));
write('app.js', read('app.js'));
write('scanner-adapters.js', read('scanner-adapters.js'));
write('reporting.js', read('reporting.js'));
write('.nojekyll', '');
const demo = {
  mode: 'demo', user: null, organization: { id: 'demo', name: 'Acme Tecnologia' },
  projects: [
    { id: 'p1', name: 'Portal do Cliente', environment: 'Produção', status: 'Ativo' },
    { id: 'p2', name: 'API de Pagamentos', environment: 'Produção', status: 'Ativo' },
    { id: 'p3', name: 'Infraestrutura Cloud', environment: 'AWS', status: 'Ativo' }
  ],
  findings: [
    { id: 'f1', projectId: 'p2', title: 'Dependência com vulnerabilidade conhecida', category: 'Código e dependências', severity: 'Crítica', status: 'Aberto', source: 'Dados demonstrativos', createdAt: '2026-12-20T12:00:00.000Z' },
    { id: 'f2', projectId: 'p1', title: 'Cabeçalhos de segurança ausentes', category: 'Testes dinâmicos', severity: 'Alta', status: 'Em análise', source: 'Dados demonstrativos', createdAt: '2026-12-21T12:00:00.000Z' },
    { id: 'f3', projectId: 'p3', title: 'Permissão IAM excessiva', category: 'Segredos e acessos', severity: 'Alta', status: 'Aberto', source: 'Dados demonstrativos', createdAt: '2026-12-22T12:00:00.000Z' },
    { id: 'f4', projectId: 'p3', title: 'Contêiner sem limite de privilégios', category: 'Nuvem e contêineres', severity: 'Média', status: 'Resolvido', source: 'Dados demonstrativos', createdAt: '2026-12-23T12:00:00.000Z' }
  ]
};
write('demo-data.js', `window.SCORPION_STATIC_DEMO = ${JSON.stringify(demo)};\n`);
console.log('Demonstração gerada em docs/');
