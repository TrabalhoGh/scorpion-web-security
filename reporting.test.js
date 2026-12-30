import test from 'node:test';
import assert from 'node:assert/strict';
import { createFindingsCsv } from './reporting.js';

test('CSV inclui apenas achados fornecidos e neutraliza fórmulas', () => {
  const data = createFindingsCsv([
    { title: '=HYPERLINK("bad")', projectId: 'p1', category: 'Código e dependências', severity: 'Alta', status: 'Aberto', source: 'Semgrep', createdAt: '2026-12-20T00:00:00.000Z' }
  ], [{ id: 'p1', name: 'API; Principal' }]);
  assert.ok(data.startsWith('\uFEFF"Achado";'));
  assert.match(data, /"'=HYPERLINK\(""bad""\)"/);
  assert.match(data, /"API; Principal"/);
  assert.match(data, /20\/12\/2026/);
  assert.equal(data.split('\r\n').length, 3);
});
