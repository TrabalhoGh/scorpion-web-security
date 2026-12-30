import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeScannerReport } from './scanner-adapters.js';

test('normaliza Semgrep preservando regra, arquivo e severidade', () => {
  const input = { version: '1.0', results: [{ check_id: 'js.security.xss', path: 'src/app.js', start: { line: 42 }, extra: { message: 'Saída sem escape', severity: 'ERROR' } }] };
  const { format, report } = normalizeScannerReport(input);
  assert.equal(format, 'Semgrep JSON');
  assert.equal(report.runs[0].results[0].properties.scorpionSeverity, 'Alta');
  assert.equal(report.runs[0].results[0].locations[0].physicalLocation.artifactLocation.uri, 'src/app.js:42');
});

test('normaliza Trivy sem perder categorias nem risco crítico', () => {
  const input = { Results: [{ Target: 'api:latest', Vulnerabilities: [{ VulnerabilityID: 'CVE-0000-0001', PkgName: 'libfoo', Severity: 'CRITICAL' }], Misconfigurations: [{ ID: 'AVD-001', Title: 'IAM amplo', Severity: 'HIGH' }], Secrets: [{ RuleID: 'aws-key', Title: 'Chave exposta', Severity: 'MEDIUM' }] }] };
  const items = normalizeScannerReport(input).report.runs[0].results;
  assert.deepEqual(items.map(x => x.properties.scorpionCategory), ['Código e dependências', 'Nuvem e contêineres', 'Segredos e acessos']);
  assert.deepEqual(items.map(x => x.properties.scorpionSeverity), ['Crítica', 'Alta', 'Média']);
  assert.ok(!JSON.stringify(items).includes('secretValue'));
});

test('normaliza alertas ZAP por instância e rejeita formato desconhecido', () => {
  const input = { site: [{ '@name': 'https://example.test', alerts: [{ pluginid: '40012', alert: 'XSS refletido', riskcode: '3', instances: [{ uri: 'https://example.test/a' }, { uri: 'https://example.test/b' }] }] }] };
  const items = normalizeScannerReport(input).report.runs[0].results;
  assert.equal(items.length, 2);
  assert.equal(items[0].properties.scorpionCategory, 'Testes dinâmicos');
  assert.equal(items[0].properties.scorpionSeverity, 'Alta');
  assert.throws(() => normalizeScannerReport({ hello: 'world' }), /Formato não reconhecido/);
});
