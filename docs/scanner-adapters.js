// Converts supported scanner JSON reports into the SARIF subset ingested by the app.
const safe = (value, limit = 120) => String(value ?? '').trim().slice(0, limit);
const category = {
  code: 'Código e dependências', dynamic: 'Testes dinâmicos',
  secrets: 'Segredos e acessos', cloud: 'Nuvem e contêineres'
};
const severity = value => ({ CRITICAL: 'Crítica', HIGH: 'Alta', ERROR: 'Alta', MEDIUM: 'Média', WARNING: 'Média', LOW: 'Baixa', INFO: 'Baixa', INFORMATIONAL: 'Baixa' })[String(value ?? '').toUpperCase()] || 'Baixa';
const result = (ruleId, title, uri, level, kind, risk) => ({
  ruleId: safe(ruleId), level,
  message: { text: safe(title) },
  locations: [{ physicalLocation: { artifactLocation: { uri: safe(uri, 300) } } }],
  properties: { scorpionCategory: category[kind], scorpionSeverity: risk }
});
const sarif = (name, results) => ({ version: '2.1.0', runs: [{ tool: { driver: { name } }, results }] });

export function normalizeScannerReport(report) {
  if (!report || typeof report !== 'object' || Array.isArray(report)) throw Error('Relatório JSON inválido.');
  if (report.version === '2.1.0' && Array.isArray(report.runs)) return { format: 'SARIF 2.1.0', report };
  if (Array.isArray(report.results) && (report.results.length || typeof report.version === 'string') && report.results.every(item => item && typeof item === 'object' && 'check_id' in item)) {
    const results = report.results.slice(0, 500).map(item => result(item.check_id, item.extra?.message || item.check_id, `${item.path || ''}:${item.start?.line || ''}`, 'warning', 'code', severity(item.extra?.severity)));
    return { format: 'Semgrep JSON', report: sarif('Semgrep', results) };
  }
  if (Array.isArray(report.Results) && report.Results.every(item => item && typeof item === 'object' && 'Target' in item)) {
    const results = [];
    for (const target of report.Results.slice(0, 100)) {
      for (const item of (Array.isArray(target.Vulnerabilities) ? target.Vulnerabilities : []).slice(0, 500)) {
        results.push(result(item.VulnerabilityID, `${item.VulnerabilityID || 'Vulnerabilidade'} · ${item.PkgName || target.Target}`, `${target.Target}:${item.PkgName || ''}`, 'warning', 'code', severity(item.Severity)));
      }
      for (const item of (Array.isArray(target.Misconfigurations) ? target.Misconfigurations : []).slice(0, 500)) {
        results.push(result(item.ID || item.AVDID, item.Title || item.Message || item.ID, target.Target, 'warning', 'cloud', severity(item.Severity)));
      }
      for (const item of (Array.isArray(target.Secrets) ? target.Secrets : []).slice(0, 500)) {
        results.push(result(item.RuleID || item.Category, `Possível segredo: ${item.Title || item.RuleID || 'verificar'}`, `${target.Target}:${item.StartLine || ''}`, 'warning', 'secrets', severity(item.Severity)));
      }
    }
    return { format: 'Trivy JSON', report: sarif('Trivy', results.slice(0, 500)) };
  }
  if (Array.isArray(report.site) && report.site.every(item => item && typeof item === 'object' && 'alerts' in item)) {
    const results = [];
    const risk = { '3': 'Alta', '2': 'Média', '1': 'Baixa', '0': 'Baixa' };
    for (const site of report.site.slice(0, 50)) for (const alert of (Array.isArray(site.alerts) ? site.alerts : []).slice(0, 200)) {
      const instances = Array.isArray(alert.instances) && alert.instances.length ? alert.instances : [{ uri: site['@name'] || '' }];
      for (const instance of instances.slice(0, 50)) results.push(result(alert.pluginid || alert.alertRef, alert.alert || alert.name, instance.uri, 'warning', 'dynamic', risk[String(alert.riskcode)] || 'Baixa'));
    }
    return { format: 'ZAP JSON tradicional', report: sarif('OWASP ZAP', results.slice(0, 500)) };
  }
  throw Error('Formato não reconhecido. Use SARIF 2.1.0, Semgrep JSON, Trivy JSON ou ZAP JSON tradicional.');
}
