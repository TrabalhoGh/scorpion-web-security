const columns = ['Achado', 'Projeto', 'Categoria', 'Severidade', 'Status', 'Origem', 'Criado em'];

function cell(value) {
  let text = String(value ?? '').replace(/[\r\n\t]+/g, ' ');
  if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function createFindingsCsv(findings, projects) {
  const names = new Map(projects.map(project => [project.id, project.name]));
  const rows = findings.map(item => [
    item.title, names.get(item.projectId) || 'Projeto', item.category,
    item.severity, item.status, item.source,
    item.createdAt ? new Date(item.createdAt).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : ''
  ]);
  return `\uFEFF${[columns, ...rows].map(row => row.map(cell).join(';')).join('\r\n')}\r\n`;
}
