import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import fs from 'node:fs';
import path from 'node:path';
import { normalizeScannerReport } from './scanner-adapters.js';

const dataFile = path.join(process.cwd(), `.scorpion-test-${process.pid}.json`);
process.env.SCORPION_DATA_FILE = dataFile;
const { handleRequest } = await import('./platform.js');
async function call(method, url, data, cookie) {
  const req = Readable.from(data ? [JSON.stringify(data)] : []);
  Object.assign(req, { method, url, headers: { host: 'localhost:3000', ...(cookie ? { cookie } : {}) }, socket: { remoteAddress: '127.0.0.1' } });
  const result = { status: 0, headers: {}, body: null };
  const res = { writeHead(status, headers) { result.status = status; result.headers = headers; }, end(value) { result.body = value ? JSON.parse(value) : null; } };
  await handleRequest(req, res);
  return result;
}

test('demonstração é somente leitura e contas ficam isoladas', async () => {
  try {
    const demo = await call('GET', '/api/bootstrap');
    assert.equal(demo.body.mode, 'demo');
    assert.equal((await call('POST', '/api/projects', { name: 'Não permitido' })).status, 401);
    const first = await call('POST', '/api/auth/register', { name: 'Ana', organization: 'Empresa A', email: 'ana@example.test', password: 'senha-forte-123' });
    assert.equal(first.status, 200);
    const cookieA = first.headers['Set-Cookie'].split(';')[0];
    const project = await call('POST', '/api/projects', { name: 'API A' }, cookieA);
    assert.equal(project.status, 201);
    const finding = await call('POST', '/api/findings', { title: 'Risco A', projectId: project.body.id, category: 'Conformidade', severity: 'Alta' }, cookieA);
    assert.equal(finding.status, 201);
    const second = await call('POST', '/api/auth/register', { name: 'Bia', organization: 'Empresa B', email: 'bia@example.test', password: 'outra-senha-123' });
    const cookieB = second.headers['Set-Cookie'].split(';')[0];
    assert.equal((await call('GET', '/api/bootstrap', null, cookieB)).body.findings.length, 0);
    assert.equal((await call('PATCH', `/api/findings/${finding.body.id}`, { status: 'Resolvido' }, cookieB)).status, 404);
    const sarif = { version: '2.1.0', runs: [{ tool: { driver: { name: 'Semgrep' } }, results: [{ ruleId: 'test.rule', level: 'error', message: { text: 'Código vulnerável' }, locations: [{ physicalLocation: { artifactLocation: { uri: 'src/a.js' } } }] }] }] };
    assert.equal((await call('POST', '/api/import/sarif', { projectId: project.body.id, report: sarif }, cookieA)).body.imported, 1);
    assert.equal((await call('POST', '/api/import/sarif', { projectId: project.body.id, report: sarif }, cookieA)).body.skipped, 1);
    const trivy = normalizeScannerReport({ Results: [{ Target: 'api:latest', Vulnerabilities: [{ VulnerabilityID: 'CVE-0000-0001', PkgName: 'libfoo', Severity: 'CRITICAL' }] }] }).report;
    assert.equal((await call('POST', '/api/import/sarif', { projectId: project.body.id, report: trivy }, cookieA)).body.imported, 1);
    const imported = (await call('GET', '/api/bootstrap', null, cookieA)).body.findings;
    assert.equal(imported.length, 3);
    assert.equal(imported[0].severity, 'Crítica');
    assert.equal(imported[0].source, 'Trivy');
    const many = { version: '2.1.0', runs: [{ tool: { driver: { name: 'Teste' } }, results: Array.from({ length: 201 }, (_, i) => ({ ruleId: `R${i}`, message: { text: `Achado ${i}` } })) }] };
    const limited = await call('POST', '/api/import/sarif', { projectId: project.body.id, report: many }, cookieA);
    assert.equal(limited.body.imported, 200);
    assert.equal(limited.body.skipped, 1);
  } finally { if (fs.existsSync(dataFile)) fs.unlinkSync(dataFile); }
});
