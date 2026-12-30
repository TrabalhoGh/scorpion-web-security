import { normalizeScannerReport, parseScannerText } from './scanner-adapters.js';
import { createFindingsCsv } from './reporting.js';
const state = { projects: [], findings: [], organization: null, user: null, mode: 'demo', view: 'overview' };
const $ = (selector) => document.querySelector(selector);
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const controls = [
  { icon: '⌘', title: 'Código e dependências', text: 'Centralize falhas no código-fonte, bibliotecas externas e imagens Docker.', tools: 'Semgrep · Trivy · Snyk · SonarQube', importable: true },
  { icon: '◎', title: 'Testes dinâmicos', text: 'Acompanhe vulnerabilidades encontradas em aplicações em execução.', tools: 'OWASP ZAP', importable: true },
  { icon: '♙', title: 'Segredos e acessos', text: 'Revise credenciais, permissões e políticas de acesso aos sistemas.', tools: 'Trivy Secrets', importable: true },
  { icon: '▥', title: 'Nuvem e contêineres', text: 'Monitore riscos em infraestrutura, clusters e servidores em nuvem.', tools: 'Trivy · Falco · GuardDuty', importable: true },
  { icon: '◇', title: 'Conformidade', text: 'Organize evidências e ações alinhadas às boas práticas e à legislação.', tools: 'OWASP Top 10 · Zero Trust · LGPD', importable: false }
];
const sevColor = { 'Crítica': '#e96a63', 'Alta': '#f39a5c', 'Média': '#dfbe58', 'Baixa': '#68a5c8' };
async function api(url, options = {}) { if (window.SCORPION_STATIC_DEMO) { if (url === '/api/bootstrap') return structuredClone(window.SCORPION_STATIC_DEMO); throw Error('A demonstração pública é somente leitura. O código está disponível no GitHub.'); } if (window.SCORPION_HOSTED_ADAPTER) return window.SCORPION_HOSTED_ADAPTER(url, options); if (location.pathname.includes('/beta/')) throw Error('A beta não conseguiu iniciar o cliente hospedado. Tente atualizar a página.'); const response = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...options }); const data = await response.json(); if (!response.ok) throw Error(data.error || 'Falha na solicitação'); return data; }
async function load() { Object.assign(state, await api('/api/bootstrap')); render(); }
function projectName(id) { return state.projects.find(p => p.id === id)?.name || 'Projeto'; }
function activeFindings() { return state.findings.filter(f => f.status !== 'Resolvido'); }
function render() {
  const account = state.mode === 'account';
  $('#workspace-name').textContent = state.organization?.name || 'Sua empresa';
  $('#workspace-initial').textContent = (state.organization?.name || 'S')[0].toUpperCase();
  $('#workspace-subtitle').textContent = account ? 'Workspace da empresa' : 'Workspace demonstrativo';
  $('#profile-name').textContent = state.user?.name || 'Visitante';
  $('#profile-subtitle').textContent = account ? state.user.email : 'Explore a demonstração';
  $('#profile-initial').textContent = account ? state.user.name.slice(0, 2).toUpperCase() : 'DE';
  $('#top-avatar').textContent = account ? state.user.name.slice(0, 2).toUpperCase() : 'DE';
  $('#mode-pill').innerHTML = account ? '<i></i> Conta ativa' : '<i></i> Ambiente demonstrativo';
  $('#account-action').textContent = window.SCORPION_STATIC_DEMO ? 'Ver código no GitHub' : account ? 'Sair' : 'Criar conta / Entrar';
  if (window.SCORPION_STATIC_DEMO) { ['new-finding-top', 'new-finding', 'new-project', 'import-sarif'].forEach(id => { $(`#${id}`).hidden = true; }); $('.notice p').textContent = 'Estes dados são fictícios. Esta demonstração pública é somente leitura; explore o fluxo e consulte o código no GitHub.'; }
  if (window.SCORPION_HOSTED_ADAPTER && !account) { $('.notice strong').textContent = 'Seu workspace começa aqui'; $('.notice p').textContent = 'Crie sua conta para organizar projetos e achados. Esta versão beta está em validação: não envie dados sensíveis ou de clientes.'; $('#mode-pill').innerHTML = '<i></i> Beta em validação'; }
  $('.notice').style.display = account ? 'none' : '';
  const active = activeFindings();
  $('#nav-count').textContent = active.length;
  const metrics = [
    ['Riscos ativos', active.length, 'em acompanhamento', '◇'],
    ['Críticos', active.filter(f => f.severity === 'Crítica').length, 'prioridade máxima', '⚑'],
    ['Projetos', state.projects.length, 'ativos no workspace', '▧'],
    ['Resolvidos', state.findings.filter(f => f.status === 'Resolvido').length, 'achados tratados', '✓']
  ];
  $('#metrics').innerHTML = metrics.map(([label, value, foot, icon]) => `<div class="metric"><div class="metric-top"><span>${label}</span><span class="metric-icon">${icon}</span></div><div class="metric-value">${value}</div><div class="metric-foot">${foot}</div></div>`).join('');
  const max = Math.max(1, ...['Crítica', 'Alta', 'Média', 'Baixa'].map(s => active.filter(f => f.severity === s).length));
  $('#severity-chart').innerHTML = ['Crítica', 'Alta', 'Média', 'Baixa'].map(s => { const count = active.filter(f => f.severity === s).length; return `<div class="severity-row"><span>${s}</span><div class="bar"><i style="width:${count / max * 100}%;background:${sevColor[s]}"></i></div><b>${count}</b></div>`; }).join('');
  $('#coverage').innerHTML = controls.slice(0, 4).map(c => `<div class="coverage-row"><span class="coverage-icon">${c.icon}</span><span><strong>${c.title}</strong><small>${state.findings.filter(f => f.category === c.title).length} achado(s) registrado(s)</small></span><span class="arrow">›</span></div>`).join('');
  $('#recent-findings').innerHTML = state.findings.length ? state.findings.slice(0, 4).map(f => `<div class="finding-row"><div class="finding-title">${esc(f.title)}<span class="finding-sub">${esc(projectName(f.projectId))} · ${esc(f.category)}</span></div><span class="badge ${f.severity}">${f.severity}</span><span class="status ${f.status.replace(' ', '-')}">${f.status}</span><span>${new Date(f.createdAt).toLocaleDateString('pt-BR')}</span></div>`).join('') : '<div class="empty">Nenhum achado registrado.</div>';
  renderFindings(); renderProjects(); renderControls();
}
function visibleFindings() {
  const query = $('#search').value.toLocaleLowerCase('pt-BR'); const sev = $('#severity-filter').value; const status = $('#status-filter').value;
  return state.findings.filter(f => (!query || `${f.title} ${projectName(f.projectId)} ${f.category}`.toLocaleLowerCase('pt-BR').includes(query)) && (!sev || f.severity === sev) && (!status || f.status === status));
}
function renderFindings() {
  const filtered = visibleFindings();
  $('#findings-table').innerHTML = `<div class="table-head"><span>Achado</span><span>Projeto</span><span>Severidade</span><span>Origem</span><span>Status</span></div>${filtered.map(f => `<div class="table-row"><div class="finding-title"><button class="finding-open" data-open-finding="${esc(f.id)}" aria-label="Abrir ficha de ${esc(f.title)}">${esc(f.title)} <span aria-hidden="true">↗</span></button><span class="finding-sub">${esc(f.category)}</span></div><span>${esc(projectName(f.projectId))}</span><span class="badge ${f.severity}">${f.severity}</span><span title="${esc(f.source)}">${esc(f.source)}</span><select data-finding="${esc(f.id)}" aria-label="Status de ${esc(f.title)}" ${window.SCORPION_STATIC_DEMO ? 'disabled' : ''}>${['Aberto', 'Em análise', 'Resolvido'].map(s => `<option ${s === f.status ? 'selected' : ''}>${s}</option>`).join('')}</select></div>`).join('') || '<div class="empty">Nenhum achado encontrado.</div>'}`;
}
function openFinding(id) {
  const finding = state.findings.find(item => item.id === id);
  if (!finding) return;
  $('#detail-title').textContent = finding.title;
  const date = new Date(finding.createdAt);
  const created = Number.isNaN(date.valueOf()) ? 'Data indisponível' : date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
  $('#detail-content').innerHTML = `<div class="detail-summary"><span class="badge ${esc(finding.severity)}">${esc(finding.severity)}</span><span class="detail-status">${esc(finding.status)}</span></div><dl class="detail-facts"><div><dt>Projeto</dt><dd>${esc(projectName(finding.projectId))}</dd></div><div><dt>Área</dt><dd>${esc(finding.category)}</dd></div><div><dt>Origem</dt><dd>${esc(finding.source)}</dd></div><div><dt>Registrado em</dt><dd>${esc(created)}</dd></div></dl><div class="detail-note"><strong>Próximo passo</strong><p>Valide o resultado na ferramenta de origem, avalie o impacto no projeto e acompanhe o status na lista de achados.</p></div><p class="detail-disclaimer">Esta ficha reúne os dados armazenados. O relatório original e suas evidências não são preservados pela plataforma.</p>`;
  $('#finding-detail').showModal();
}
function renderProjects() { $('#projects-list').innerHTML = state.projects.map(p => `<article class="project-card"><div class="project-icon">▧</div><h2>${esc(p.name)}</h2><p>${esc(p.environment)} · ${esc(p.status)}</p><footer><span>${state.findings.filter(f => f.projectId === p.id && f.status !== 'Resolvido').length} riscos ativos</span><strong>● Monitorado</strong></footer></article>`).join(''); }
function renderControls() { $('#controls-list').innerHTML = controls.map(c => `<article class="control-card"><div class="control-icon">${c.icon}</div><h2>${c.title}</h2><p>${c.text}</p><span class="integration-state">${c.importable ? 'Importação de relatório' : 'Referências de trabalho'}</span><small>${c.tools}</small></article>`).join(''); }
function navigate(view) { state.view = view; document.querySelectorAll('.view').forEach(el => el.classList.toggle('active', el.id === `${view}-view`)); document.querySelectorAll('.nav').forEach(el => el.classList.toggle('active', el.dataset.view === view)); $('#crumb').textContent = ({ overview: 'Visão geral', findings: 'Achados', projects: 'Projetos', controls: 'Controles' })[view]; window.scrollTo({ top: 0, behavior: 'smooth' }); }
function field(label, name, type = 'text', options = []) { return `<label class="field"><span>${label}</span>${type === 'select' ? `<select name="${name}" required>${options.map(([value, text]) => `<option value="${esc(value)}">${esc(text)}</option>`).join('')}</select>` : `<input name="${name}" type="text" maxlength="120" required placeholder="${esc(label)}">`}</label>`; }
function openModal(kind) {
  if (state.mode !== 'account') return openAuth('register');
  $('#modal').dataset.kind = kind; $('#form-error').textContent = '';
  $('#modal-eyebrow').textContent = kind === 'project' ? 'SUPERFÍCIE MONITORADA' : 'GESTÃO DE RISCOS';
  $('#modal-title').textContent = kind === 'project' ? 'Novo projeto' : 'Registrar achado';
  $('#modal-fields').innerHTML = kind === 'project' ? field('Nome do projeto', 'name') + field('Ambiente', 'environment', 'select', [['Produção', 'Produção'], ['Homologação', 'Homologação'], ['AWS', 'AWS'], ['Azure', 'Azure'], ['GCP', 'GCP']]) : field('Título do achado', 'title') + field('Projeto', 'projectId', 'select', state.projects.map(p => [p.id, p.name])) + field('Categoria', 'category', 'select', controls.map(c => [c.title, c.title])) + field('Severidade', 'severity', 'select', ['Crítica', 'Alta', 'Média', 'Baixa'].map(s => [s, s])) + field('Origem', 'source');
  $('#modal').showModal();
}
document.addEventListener('click', event => {
  const nav = event.target.closest('[data-view], [data-go]'); if (nav) navigate(nav.dataset.view || nav.dataset.go);
});
document.querySelectorAll('.nav').forEach(el => el.addEventListener('click', () => navigate(el.dataset.view)));
$('#new-finding-top').onclick = $('#new-finding').onclick = () => openModal('finding');
$('#new-project').onclick = () => openModal('project');
$('#notice-action').onclick = $('#help-import').onclick = () => navigate('controls');
$('#close-modal').onclick = $('#cancel-modal').onclick = () => $('#modal').close();
$('#modal-form').addEventListener('submit', async event => {
  event.preventDefault(); const data = Object.fromEntries(new FormData(event.currentTarget));
  try { await api($('#modal').dataset.kind === 'project' ? '/api/projects' : '/api/findings', { method: 'POST', body: JSON.stringify(data) }); $('#modal').close(); await load(); navigate($('#modal').dataset.kind === 'project' ? 'projects' : 'findings'); }
  catch (error) { $('#form-error').textContent = error.message; }
});
$('#findings-table').addEventListener('change', async event => {
  const select = event.target.closest('[data-finding]'); if (!select) return;
  if (state.mode !== 'account') { await load(); openAuth('register'); return; }
  try { await api(`/api/findings/${encodeURIComponent(select.dataset.finding)}`, { method: 'PATCH', body: JSON.stringify({ status: select.value }) }); await load(); }
  catch (error) { alert(error.message); await load(); }
});
$('#findings-table').addEventListener('click', event => { const button = event.target.closest('[data-open-finding]'); if (button) openFinding(button.dataset.openFinding); });
$('#close-detail').onclick = $('#detail-done').onclick = () => $('#finding-detail').close();
['search', 'severity-filter', 'status-filter'].forEach(id => $(`#${id}`).addEventListener(id === 'search' ? 'input' : 'change', renderFindings));
$('#export-csv').onclick = () => {
  const csv = createFindingsCsv(visibleFindings(), state.projects);
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url; link.download = `scorpion-achados-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
function openAuth(mode = 'register') {
  $('#auth-modal').dataset.mode = mode; $('#auth-error').textContent = '';
  $('#auth-title').textContent = mode === 'register' ? 'Criar conta' : 'Entrar';
  $('#auth-submit').textContent = mode === 'register' ? 'Criar conta' : 'Entrar';
  $('#switch-auth').textContent = mode === 'register' ? 'Já tenho conta' : 'Criar conta';
  $('#auth-fields').innerHTML = `${mode === 'register' ? '<label class="field"><span>Seu nome</span><input name="name" autocomplete="name" required maxlength="80"></label><label class="field"><span>Nome da empresa</span><input name="organization" autocomplete="organization" required maxlength="80"></label>' : ''}<label class="field"><span>Email profissional</span><input name="email" type="email" autocomplete="email" required maxlength="254"></label><label class="field"><span>Senha${mode === 'register' ? ' (mínimo de 12 caracteres)' : ''}</span><input name="password" type="password" autocomplete="${mode === 'register' ? 'new-password' : 'current-password'}" required minlength="${mode === 'register' ? '12' : '1'}" maxlength="128"></label>`;
  $('#auth-modal').showModal();
}
$('#account-action').addEventListener('click', async () => { if (window.SCORPION_STATIC_DEMO) { location.href = 'https://github.com/TrabalhoGh/scorpion-web-security'; return; } if (state.mode === 'account') { await api('/api/auth/logout', { method: 'POST' }); await load(); navigate('overview'); } else openAuth('register'); });
$('#close-auth').onclick = () => $('#auth-modal').close();
$('#switch-auth').onclick = () => { const next = $('#auth-modal').dataset.mode === 'register' ? 'login' : 'register'; $('#auth-modal').close(); openAuth(next); };
$('#auth-form').addEventListener('submit', async event => {
  event.preventDefault(); const mode = $('#auth-modal').dataset.mode;
  try { const result = await api(`/api/auth/${mode}`, { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))) }); $('#auth-modal').close(); await load(); navigate('overview'); if (result.pending) alert('Confira seu email e confirme a conta antes de entrar.'); }
  catch (error) { $('#auth-error').textContent = error.message; }
});
let pendingImport = null;
const resetImport = () => { pendingImport = null; $('#import-form').reset(); $('#import-preview').hidden = true; $('#import-preview').innerHTML = ''; $('#import-submit').disabled = true; $('#import-error').textContent = ''; };
$('#import-sarif').onclick = () => {
  if (state.mode !== 'account') return openAuth('register');
  if (!state.projects.length) { navigate('projects'); return openModal('project'); }
  resetImport();
  $('#import-project').innerHTML = state.projects.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
  $('#import-modal').showModal();
};
$('#close-import').onclick = $('#cancel-import').onclick = () => { $('#import-modal').close(); resetImport(); };
$('#import-form').elements.report.addEventListener('change', async event => {
  pendingImport = null; $('#import-submit').disabled = true; $('#import-preview').hidden = true; $('#import-error').textContent = '';
  const file = event.currentTarget.files[0];
  if (!file) return;
  if (file.size > 1_800_000) { $('#import-error').textContent = 'Escolha um arquivo menor que 1,8 MB.'; return; }
  try {
    const normalized = normalizeScannerReport(parseScannerText(await file.text()));
    if (event.currentTarget.files[0] !== file) return;
    if (normalized.report.runs.length > 100) throw Error('O relatório tem mais de 100 execuções. Divida o arquivo.');
    const count = normalized.report.runs.reduce((sum, run) => sum + (Array.isArray(run.results) ? run.results.length : 0), 0);
    if (!count) throw Error('Nenhum achado de segurança foi encontrado nesse arquivo.');
    pendingImport = normalized.report;
    $('#import-preview').innerHTML = `<strong>${esc(normalized.format)}</strong><span>${count} resultado(s) detectado(s) · até ${Math.min(count, 200)} serão processados.</span>${count > 200 ? '<small>Divida o relatório para importar os demais resultados.</small>' : ''}`;
    $('#import-preview').hidden = false;
    $('#import-submit').disabled = false;
  } catch (error) { $('#import-error').textContent = error.message; }
});
$('#import-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (!pendingImport) { $('#import-error').textContent = 'Selecione um relatório válido.'; return; }
  $('#import-submit').disabled = true;
  try {
    const result = await api('/api/import/sarif', { method: 'POST', body: JSON.stringify({ projectId: event.currentTarget.elements.projectId.value, report: pendingImport }) });
    $('#import-modal').close(); resetImport(); await load();
    alert(`${result.imported} achado(s) importado(s). ${result.skipped} ignorado(s).`);
  } catch (error) { $('#import-error').textContent = error.message; $('#import-submit').disabled = false; }
});
load().catch(error => { $('.content').innerHTML = `<div class="empty">Não foi possível carregar o painel: ${esc(error.message)}</div>`; });
