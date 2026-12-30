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

export function parseScannerText(text) {
  try { return JSON.parse(text); }
  catch {
    const lines = text.split(/\r?\n/).filter(line => line.trim());
    if (!lines.length || lines.length > 500) throw Error('Arquivo JSON inválido ou com eventos demais.');
    let events;
    try { events = lines.map(line => JSON.parse(line)); }
    catch { throw Error('Arquivo JSON inválido.'); }
    if (events.every(item => item && typeof item.rule === 'string' && typeof item.priority === 'string')) return events;
    throw Error('Formato de linhas JSON não reconhecido.');
  }
}

export function normalizeScannerReport(report) {
  if (!report || typeof report !== 'object') throw Error('Relatório JSON inválido.');
  const snykReports = Array.isArray(report) ? report : [report];
  if (snykReports.length && snykReports.every(item => item && Array.isArray(item.vulnerabilities))) {
    const items = snykReports.flatMap(item => item.vulnerabilities.slice(0, 500));
    return { format: 'Snyk JSON', report: sarif('Snyk', items.slice(0, 500).map(item => result(item.id, item.title || item.id, `${item.packageName || ''}:${item.version || ''}`, 'warning', 'code', severity(item.severity)))) };
  }
  const guardDuty = Array.isArray(report) ? report : [report.detail || report];
  if (guardDuty.length && guardDuty.every(item => item && typeof item.type === 'string' && item.resource && Number.isFinite(Number(item.severity)))) {
    const items = guardDuty.slice(0, 500).map(item => {
      const n = Number(item.severity);
      const risk = n >= 9 ? 'Crítica' : n >= 7 ? 'Alta' : n >= 4 ? 'Média' : 'Baixa';
      const resource = item.resource.instanceDetails?.instanceId || item.resource.accessKeyDetails?.accessKeyId || item.resource.s3BucketDetails?.[0]?.name || item.resource.resourceType || '';
      return result(item.id || item.type, item.title || item.type, resource, 'warning', 'cloud', risk);
    });
    return { format: 'GuardDuty JSON', report: sarif('AWS GuardDuty', items) };
  }
  const falco = Array.isArray(report) ? report : [report];
  if (falco.length && falco.every(item => item && typeof item.rule === 'string' && typeof item.priority === 'string' && item.output_fields)) {
    const items = falco.slice(0, 500).map(item => result(item.rule, item.rule, `${item.hostname || ''}:${item.output_fields['container.id'] || item.output_fields['k8s.pod.name'] || ''}`, 'warning', 'cloud', severity(item.priority)));
    return { format: 'Falco JSON', report: sarif('Falco', items) };
  }
  if (Array.isArray(report)) throw Error('Lista JSON não reconhecida.');
  if (report.version === '2.1.0' && Array.isArray(report.runs)) return { format: 'SARIF 2.1.0', report };
  if (Array.isArray(report.issues) && report.issues.every(item => item && typeof item === 'object' && 'rule' in item)) {
    const security = report.issues.filter(item => item.type === 'VULNERABILITY' || item.impacts?.some(impact => impact.softwareQuality === 'SECURITY'));
    const sonarSeverity = value => ({ BLOCKER: 'Crítica', CRITICAL: 'Alta', MAJOR: 'Média', MINOR: 'Baixa', INFO: 'Baixa' })[String(value ?? '').toUpperCase()] || severity(value);
    const items = security.slice(0, 500).map(item => result(item.key || item.rule, item.message || item.rule, `${item.component || ''}:${item.line || item.textRange?.startLine || ''}`, 'warning', 'code', sonarSeverity(item.impacts?.find(impact => impact.softwareQuality === 'SECURITY')?.severity || item.severity)));
    return { format: 'SonarQube issues JSON', report: sarif('SonarQube', items) };
  }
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
  throw Error('Formato não reconhecido. Consulte os formatos aceitos na documentação de integrações.');
}
