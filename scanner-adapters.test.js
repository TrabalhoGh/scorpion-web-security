import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeScannerReport, parseScannerText } from './scanner-adapters.js';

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

test('normaliza Snyk e filtra questões não relacionadas à segurança do SonarQube', () => {
  const snyk = normalizeScannerReport({ vulnerabilities: [{ id: 'SNYK-JS-1', title: 'Dependência vulnerável', severity: 'critical', packageName: 'libfoo', version: '1.0' }] });
  assert.equal(snyk.report.runs[0].results[0].properties.scorpionSeverity, 'Crítica');
  const sonar = normalizeScannerReport({ issues: [
    { key: 'sec-1', rule: 'js:S001', type: 'VULNERABILITY', message: 'Validação ausente', component: 'app:src/a.js', severity: 'BLOCKER' },
    { key: 'style-1', rule: 'js:S002', type: 'CODE_SMELL', message: 'Estilo', component: 'app:src/a.js', severity: 'MINOR' }
  ] });
  assert.equal(sonar.report.runs[0].results.length, 1);
  assert.equal(sonar.report.runs[0].results[0].properties.scorpionSeverity, 'Crítica');
});

test('normaliza GuardDuty e Falco sem copiar dados de evento', () => {
  const guard = normalizeScannerReport({ id: 'finding-1', type: 'UnauthorizedAccess:EC2/SSHBruteForce', title: 'Acesso suspeito', severity: 9.1, resource: { resourceType: 'Instance', instanceDetails: { instanceId: 'i-123' } } });
  assert.equal(guard.report.runs[0].results[0].properties.scorpionSeverity, 'Crítica');
  const raw = '{"rule":"Shell in container","priority":"Critical","hostname":"host-1","output":"sensitive command line","output_fields":{"container.id":"abc","proc.cmdline":"secret=abc"}}\n';
  const falco = normalizeScannerReport(parseScannerText(raw));
  assert.equal(falco.report.runs[0].results[0].properties.scorpionCategory, 'Nuvem e contêineres');
  assert.ok(!JSON.stringify(falco.report).includes('secret=abc'));
});
