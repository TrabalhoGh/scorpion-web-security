-- Scorpion Web Security: esquema inicial para uma organização por conta.
-- Execute em um projeto Supabase novo. Não contém dados demonstrativos.
begin;

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  created_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  environment text not null default 'Produção' check (char_length(environment) between 1 and 40),
  status text not null default 'Ativo' check (status in ('Ativo', 'Arquivado')),
  created_at timestamptz not null default now(),
  unique (id, organization_id)
);

create table public.findings (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  project_id uuid not null,
  title text not null check (char_length(title) between 1 and 120),
  category text not null check (category in ('Código e dependências', 'Testes dinâmicos', 'Segredos e acessos', 'Nuvem e contêineres', 'Conformidade')),
  severity text not null check (severity in ('Crítica', 'Alta', 'Média', 'Baixa')),
  status text not null default 'Aberto' check (status in ('Aberto', 'Em análise', 'Resolvido')),
  source text not null default 'Registro manual' check (char_length(source) between 1 and 80),
  fingerprint text,
  created_at timestamptz not null default now(),
  foreign key (project_id, organization_id) references public.projects(id, organization_id) on delete cascade
);

create unique index findings_project_fingerprint_unique on public.findings(project_id, fingerprint) where fingerprint is not null;
create index projects_organization_idx on public.projects(organization_id);
create index findings_organization_created_idx on public.findings(organization_id, created_at desc);

alter table public.organizations enable row level security;
alter table public.projects enable row level security;
alter table public.findings enable row level security;

revoke all on public.organizations, public.projects, public.findings from anon, authenticated;
grant select, insert on public.organizations to authenticated;
grant update (name) on public.organizations to authenticated;
grant select, insert on public.projects to authenticated;
grant update (name, environment, status) on public.projects to authenticated;
grant select, insert on public.findings to authenticated;
grant update (status) on public.findings to authenticated;

create policy organizations_select_owned on public.organizations for select to authenticated
  using (owner_id = (select auth.uid()));
create policy organizations_insert_owned on public.organizations for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy organizations_update_owned on public.organizations for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create policy projects_select_owned on public.projects for select to authenticated
  using (exists (select 1 from public.organizations o where o.id = organization_id and o.owner_id = (select auth.uid())));
create policy projects_insert_owned on public.projects for insert to authenticated
  with check (exists (select 1 from public.organizations o where o.id = organization_id and o.owner_id = (select auth.uid())));
create policy projects_update_owned on public.projects for update to authenticated
  using (exists (select 1 from public.organizations o where o.id = organization_id and o.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.organizations o where o.id = organization_id and o.owner_id = (select auth.uid())));

create policy findings_select_owned on public.findings for select to authenticated
  using (exists (select 1 from public.organizations o where o.id = organization_id and o.owner_id = (select auth.uid())));
create policy findings_insert_owned on public.findings for insert to authenticated
  with check (exists (select 1 from public.organizations o where o.id = organization_id and o.owner_id = (select auth.uid())));
create policy findings_update_owned on public.findings for update to authenticated
  using (exists (select 1 from public.organizations o where o.id = organization_id and o.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.organizations o where o.id = organization_id and o.owner_id = (select auth.uid())));

commit;
