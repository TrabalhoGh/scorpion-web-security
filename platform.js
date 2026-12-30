import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const file = process.env.SCORPION_DATA_FILE || path.join(root, 'data.json');
const demo = {
  organizations: [{ id: 'demo', name: 'Acme Tecnologia' }], users: [], sessions: [], audit: [],
  projects: [{ id: 'p1', organizationId: 'demo', name: 'Portal do Cliente', environment: 'Produção', status: 'Ativo' }, { id: 'p2', organizationId: 'demo', name: 'API de Pagamentos', environment: 'Produção', status: 'Ativo' }, { id: 'p3', organizationId: 'demo', name: 'Infraestrutura Cloud', environment: 'AWS', status: 'Ativo' }],
  findings: [
    { id: 'f1', organizationId: 'demo', projectId: 'p2', title: 'Dependência com vulnerabilidade conhecida', category: 'Código e dependências', severity: 'Crítica', status: 'Aberto', source: 'Dados demonstrativos', createdAt: '2026-12-20T12:00:00.000Z' },
    { id: 'f2', organizationId: 'demo', projectId: 'p1', title: 'Cabeçalhos de segurança ausentes', category: 'Testes dinâmicos', severity: 'Alta', status: 'Em análise', source: 'Dados demonstrativos', createdAt: '2026-12-21T12:00:00.000Z' },
    { id: 'f3', organizationId: 'demo', projectId: 'p3', title: 'Permissão IAM excessiva', category: 'Segredos e acessos', severity: 'Alta', status: 'Aberto', source: 'Dados demonstrativos', createdAt: '2026-12-22T12:00:00.000Z' },
    { id: 'f4', organizationId: 'demo', projectId: 'p3', title: 'Contêiner sem limite de privilégios', category: 'Nuvem e contêineres', severity: 'Média', status: 'Resolvido', source: 'Dados demonstrativos', createdAt: '2026-12-23T12:00:00.000Z' }
  ]
};
const db = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : structuredClone(demo);
for (const key of ['users', 'sessions', 'audit']) db[key] ||= [];
const save = () => { const temp = `${file}.tmp`; fs.writeFileSync(temp, JSON.stringify(db, null, 2), { mode: 0o600 }); fs.renameSync(temp, file); };
const clean = (v, max = 120) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const digest = v => crypto.createHash('sha256').update(v).digest('hex');
const passwordHash = (v, salt = crypto.randomBytes(16).toString('hex')) => `${salt}:${crypto.scryptSync(v, salt, 64).toString('hex')}`;
const passwordValid = (v, stored) => { const [salt, expected] = stored.split(':'); const a = Buffer.from(passwordHash(v, salt).split(':')[1], 'hex'); const b = Buffer.from(expected, 'hex'); return a.length === b.length && crypto.timingSafeEqual(a, b); };
const respond = (res, status, value, headers = {}) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers }); res.end(JSON.stringify(value)); };
const error = (status, message) => Object.assign(new Error(message), { status });
const input = (req, limit = 100_000) => new Promise((resolve, reject) => { let raw = ''; req.on('data', part => { raw += part; if (raw.length > limit) reject(error(413, 'Arquivo muito grande.')); }); req.on('end', () => { try { resolve(JSON.parse(raw || '{}')); } catch { reject(error(400, 'JSON inválido.')); } }); });
const cookie = req => req.headers.cookie?.match(/(?:^|;\s*)scorpion_session=([^;]+)/)?.[1];
const userFor = req => { const value = cookie(req); const session = value && db.sessions.find(s => s.hash === digest(value) && s.expires > Date.now()); return session && db.users.find(u => u.id === session.userId); };
const log = (user, action, targetId) => db.audit.push({ id: crypto.randomUUID(), organizationId: user.organizationId, actorId: user.id, action, targetId, createdAt: new Date().toISOString() });
const session = (req, res, user) => { const value = crypto.randomBytes(32).toString('hex'); db.sessions.push({ hash: digest(value), userId: user.id, expires: Date.now() + 604800000 }); save(); const secure = req.socket.encrypted || req.headers['x-forwarded-proto'] === 'https'; respond(res, 200, { ok: true }, { 'Set-Cookie': `scorpion_session=${value}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800${secure ? '; Secure' : ''}` }); };
const attempts = new Map();
const severities = ['Crítica', 'Alta', 'Média', 'Baixa'];
const categories = ['Código e dependências', 'Testes dinâmicos', 'Segredos e acessos', 'Nuvem e contêineres', 'Conformidade'];
const statuses = ['Aberto', 'Em análise', 'Resolvido'];

export async function handleRequest(req, res) {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (url.pathname.startsWith('/api/')) {
      if (!['GET', 'HEAD'].includes(req.method) && req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) throw error(403, 'Origem não permitida.');
      if (req.method === 'POST' && url.pathname === '/api/auth/register') {
        const data = await input(req); const name = clean(data.name, 80), organization = clean(data.organization, 80), email = clean(data.email, 254).toLowerCase();
        if (!name || !organization || !/^\S+@\S+\.\S+$/.test(email) || typeof data.password !== 'string' || data.password.length < 12 || data.password.length > 128) throw error(400, 'Informe nome, empresa, email e senha de 12 a 128 caracteres.');
        if (db.users.some(u => u.email === email)) throw error(409, 'Email já cadastrado.');
        const orgId = crypto.randomUUID(); const user = { id: crypto.randomUUID(), organizationId: orgId, name, email, passwordHash: passwordHash(data.password), role: 'owner' };
        db.organizations.push({ id: orgId, name: organization }); db.users.push(user); log(user, 'organization.created', orgId); return session(req, res, user);
      }
      if (req.method === 'POST' && url.pathname === '/api/auth/login') {
        const data = await input(req); const email = clean(data.email, 254).toLowerCase(); const key = req.socket.remoteAddress || 'unknown'; let rate = attempts.get(key) || { count: 0, until: Date.now() + 900000 };
        if (Date.now() > rate.until) rate = { count: 0, until: Date.now() + 900000 };
        if (rate.count >= 10) throw error(429, 'Muitas tentativas. Aguarde 15 minutos.');
        const user = db.users.find(u => u.email === email);
        if (!user || typeof data.password !== 'string' || !passwordValid(data.password, user.passwordHash)) { rate.count++; attempts.set(key, rate); throw error(401, 'Email ou senha inválidos.'); }
        attempts.delete(key); return session(req, res, user);
      }
      if (req.method === 'POST' && url.pathname === '/api/auth/logout') { const value = cookie(req); if (value) db.sessions = db.sessions.filter(s => s.hash !== digest(value)); save(); return respond(res, 200, { ok: true }, { 'Set-Cookie': 'scorpion_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' }); }
      const user = userFor(req), tenant = user?.organizationId || 'demo';
      if (req.method === 'GET' && url.pathname === '/api/bootstrap') return respond(res, 200, { mode: user ? 'account' : 'demo', user: user ? { name: user.name, email: user.email } : null, organization: db.organizations.find(o => o.id === tenant), projects: db.projects.filter(p => p.organizationId === tenant), findings: db.findings.filter(f => f.organizationId === tenant) });
      if (!user) throw error(401, 'Entre na sua conta para salvar alterações.');
      if (req.method === 'POST' && url.pathname === '/api/projects') { const data = await input(req), name = clean(data.name, 80); if (!name) throw error(400, 'Nome do projeto obrigatório.'); const item = { id: crypto.randomUUID(), organizationId: tenant, name, environment: clean(data.environment, 40) || 'Produção', status: 'Ativo' }; db.projects.push(item); log(user, 'project.created', item.id); save(); return respond(res, 201, item); }
      if (req.method === 'POST' && url.pathname === '/api/findings') { const data = await input(req), title = clean(data.title); if (!title || !db.projects.some(p => p.id === data.projectId && p.organizationId === tenant) || !severities.includes(data.severity) || !categories.includes(data.category)) throw error(400, 'Dados do achado inválidos.'); const item = { id: crypto.randomUUID(), organizationId: tenant, projectId: data.projectId, title, category: data.category, severity: data.severity, status: 'Aberto', source: clean(data.source, 80) || 'Registro manual', createdAt: new Date().toISOString() }; db.findings.unshift(item); log(user, 'finding.created', item.id); save(); return respond(res, 201, item); }
      if (req.method === 'POST' && url.pathname === '/api/import/sarif') {
        const data = await input(req, 2_000_000);
        if (!db.projects.some(p => p.id === data.projectId && p.organizationId === tenant)) throw error(400, 'Projeto inválido.');
        if (data.report?.version !== '2.1.0' || !Array.isArray(data.report.runs) || data.report.runs.length > 100 || !data.report.runs.every(run => run && typeof run === 'object')) throw error(400, 'Relatório SARIF 2.1.0 inválido ou com execuções demais.');
        let imported = 0, skipped = 0, processed = 0;
        for (const run of data.report.runs) {
          const source = clean(run.tool?.driver?.name, 80) || 'SARIF';
          for (const result of (Array.isArray(run.results) ? run.results : [])) {
            if (processed++ >= 200) { skipped++; continue; }
            if (!result || typeof result !== 'object') { skipped++; continue; }
            const title = clean(result.message?.text || result.ruleId, 120);
            if (!title) { skipped++; continue; }
            const location = clean(result.locations?.[0]?.physicalLocation?.artifactLocation?.uri, 300);
            const fingerprint = digest(`${source}|${data.projectId}|${result.ruleId || ''}|${location}|${title}`);
            if (db.findings.some(f => f.organizationId === tenant && f.fingerprint === fingerprint)) { skipped++; continue; }
            const level = result.level || 'warning'; const inferred = level === 'error' ? 'Alta' : level === 'warning' ? 'Média' : 'Baixa';
            const severity = severities.includes(result.properties?.scorpionSeverity) ? result.properties.scorpionSeverity : inferred;
            const category = categories.includes(result.properties?.scorpionCategory) ? result.properties.scorpionCategory : 'Código e dependências';
            const item = { id: crypto.randomUUID(), organizationId: tenant, projectId: data.projectId, title, category, severity, status: 'Aberto', source, fingerprint, createdAt: new Date().toISOString() };
            db.findings.unshift(item); imported++;
          }
        }
        log(user, 'sarif.imported', data.projectId); save(); return respond(res, 201, { imported, skipped });
      }
      const match = url.pathname.match(/^\/api\/findings\/([^/]+)$/);
      if (req.method === 'PATCH' && match) { const item = db.findings.find(f => f.id === match[1] && f.organizationId === tenant); if (!item) throw error(404, 'Achado não encontrado.'); const data = await input(req); if (!statuses.includes(data.status)) throw error(400, 'Status inválido.'); item.status = data.status; log(user, 'finding.status_updated', item.id); save(); return respond(res, 200, item); }
      throw error(404, 'Rota não encontrada.');
    }
    if (!['GET', 'HEAD'].includes(req.method)) throw error(405, 'Método não permitido.');
    const files = { '/': ['landing.html', 'text/html'], '/app': ['index.html', 'text/html'], '/styles.css': ['styles.css', 'text/css'], '/premium.css': ['premium.css', 'text/css'], '/brand-mark.svg': ['assets/brand-mark.svg', 'image/svg+xml'], '/app.js': ['app.js', 'text/javascript'], '/scanner-adapters.js': ['scanner-adapters.js', 'text/javascript'], '/reporting.js': ['reporting.js', 'text/javascript'], '/landing.css': ['landing.css', 'text/css'], '/demo.mp4': ['demo-video/scorpion-demo.mp4', 'video/mp4'], '/demo-poster.png': ['demo-video/frames/01-overview.png', 'image/png'] };
    const entry = files[url.pathname]; if (!entry) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': `${entry[1]}; charset=utf-8`, 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'" });
    if (req.method === 'HEAD') return res.end(); fs.createReadStream(path.join(root, entry[0])).pipe(res);
  } catch (e) { respond(res, e.status || 500, { error: e.status ? e.message : 'Erro interno.' }); }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) http.createServer(handleRequest).listen(Number(process.env.PORT || 3000), () => console.log(`Scorpion Security em http://localhost:${process.env.PORT || 3000}`));
