import { createClient } from '@supabase/supabase-js';

// This is a publishable key. Authorization is enforced by Postgres grants and RLS.
const supabase = createClient('https://eqthupriadrtegrklbjc.supabase.co', 'sb_publishable_d9XWraPCy0yOVfJRcuNfVQ_BfoayVQ3', { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
let organization = null;
const demo = { mode: 'demo', user: null, organization: { id: 'demo', name: 'Demonstração' }, projects: [], findings: [] };
const value = response => { if (response.error) throw Error(response.error.message); return response.data; };
const projectView = p => ({ id: p.id, organizationId: p.organization_id, name: p.name, environment: p.environment, status: p.status });
const findingView = f => ({ id: f.id, organizationId: f.organization_id, projectId: f.project_id, title: f.title, category: f.category, severity: f.severity, status: f.status, source: f.source, createdAt: f.created_at });

async function ensureOrganization(user) {
  let org = value(await supabase.from('organizations').select('id,name').eq('owner_id', user.id).maybeSingle());
  if (org) return org;
  const name = String(user.user_metadata?.organization || 'Minha empresa').trim().slice(0, 80) || 'Minha empresa';
  const created = await supabase.from('organizations').insert({ owner_id: user.id, name }).select('id,name').single();
  if (created.error?.code === '23505') return value(await supabase.from('organizations').select('id,name').eq('owner_id', user.id).single());
  return value(created);
}

async function bootstrap() {
  const { data, error } = await supabase.auth.getUser();
  if (error && error.name !== 'AuthSessionMissingError') throw Error(error.message);
  if (!data.user) { organization = null; return demo; }
  const user = data.user;
  organization = await ensureOrganization(user);
  const projects = value(await supabase.from('projects').select('id,organization_id,name,environment,status').eq('organization_id', organization.id).order('created_at', { ascending: false }));
  const findings = value(await supabase.from('findings').select('id,organization_id,project_id,title,category,severity,status,source,created_at').eq('organization_id', organization.id).order('created_at', { ascending: false }));
  return { mode: 'account', user: { name: String(user.user_metadata?.name || user.email?.split('@')[0] || 'Usuário'), email: user.email }, organization, projects: projects.map(projectView), findings: findings.map(findingView) };
}

async function importSarif({ projectId, report }) {
  if (report?.version !== '2.1.0' || !Array.isArray(report.runs) || report.runs.length > 100 || !report.runs.every(run => run && typeof run === 'object')) throw Error('Relatório SARIF 2.1.0 inválido ou com execuções demais.');
  const project = value(await supabase.from('projects').select('id').eq('id', projectId).eq('organization_id', organization.id).maybeSingle());
  if (!project) throw Error('Projeto inválido.');
  let imported = 0, skipped = 0, processed = 0;
  const seen = new Set();
  for (const run of report.runs) {
    const source = String(run.tool?.driver?.name || 'SARIF').trim().slice(0, 80) || 'SARIF';
    for (const result of (Array.isArray(run.results) ? run.results : [])) {
      if (processed++ >= 200) { skipped++; continue; }
      if (!result || typeof result !== 'object') { skipped++; continue; }
      const title = String(result.message?.text || result.ruleId || '').trim().slice(0, 120);
      if (!title) { skipped++; continue; }
      const location = String(result.locations?.[0]?.physicalLocation?.artifactLocation?.uri || '').slice(0, 300);
      const raw = new TextEncoder().encode(`${source}|${projectId}|${result.ruleId || ''}|${location}|${title}`);
      const fingerprint = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', raw)), b => b.toString(16).padStart(2, '0')).join('');
      if (seen.has(fingerprint)) { skipped++; continue; } seen.add(fingerprint);
      const inferred = result.level === 'error' ? 'Alta' : result.level === 'warning' ? 'Média' : 'Baixa';
      const severity = ['Crítica', 'Alta', 'Média', 'Baixa'].includes(result.properties?.scorpionSeverity) ? result.properties.scorpionSeverity : inferred;
      const category = ['Código e dependências', 'Testes dinâmicos', 'Segredos e acessos', 'Nuvem e contêineres', 'Conformidade'].includes(result.properties?.scorpionCategory) ? result.properties.scorpionCategory : 'Código e dependências';
      const { error } = await supabase.from('findings').insert({ organization_id: organization.id, project_id: projectId, title, category, severity, status: 'Aberto', source, fingerprint });
      if (error?.code === '23505') skipped++; else if (error) throw Error(error.message); else imported++;
    }
  }
  return { imported, skipped };
}

window.SCORPION_HOSTED_ADAPTER = async (url, options = {}) => {
  const payload = options.body ? JSON.parse(options.body) : {};
  if (url === '/api/bootstrap') return bootstrap();
  if (url === '/api/auth/register') { const { data, error } = await supabase.auth.signUp({ email: payload.email, password: payload.password, options: { data: { name: payload.name, organization: payload.organization }, emailRedirectTo: location.origin + location.pathname } }); if (error) throw Error(error.message); return { pending: !data.session }; }
  if (url === '/api/auth/login') { value(await supabase.auth.signInWithPassword({ email: payload.email, password: payload.password })); return { ok: true }; }
  if (url === '/api/auth/logout') { value(await supabase.auth.signOut()); organization = null; return { ok: true }; }
  if (!organization) throw Error('Entre na sua conta para salvar alterações.');
  if (url === '/api/projects' && options.method === 'POST') return projectView(value(await supabase.from('projects').insert({ organization_id: organization.id, name: payload.name, environment: payload.environment }).select().single()));
  if (url === '/api/findings' && options.method === 'POST') return findingView(value(await supabase.from('findings').insert({ organization_id: organization.id, project_id: payload.projectId, title: payload.title, category: payload.category, severity: payload.severity, source: payload.source || 'Registro manual' }).select().single()));
  if (url === '/api/import/sarif' && options.method === 'POST') return importSarif(payload);
  const match = url.match(/^\/api\/findings\/([^/]+)$/);
  if (match && options.method === 'PATCH') return findingView(value(await supabase.from('findings').update({ status: payload.status }).eq('id', match[1]).eq('organization_id', organization.id).select().single()));
  throw Error('Rota não encontrada.');
};
