# Scorpion Web Security

Central aberta para acompanhar riscos de segurança por empresa e projeto. **Nome provisório e produto em desenvolvimento.**

**[Demonstração pública](https://trabalhogh.github.io/scorpion-web-security/)** · [Vídeo demonstrativo](https://trabalhogh.github.io/scorpion-web-security/demo.mp4) · [Código no GitHub](https://github.com/TrabalhoGh/scorpion-web-security)

Código sob [licença MIT](LICENSE). O uso das marcas e nomes de ferramentas citadas não implica parceria ou integração ativa.

## Estado do produto

Já funciona: página de apresentação, demonstração pública somente leitura, cadastro e login na versão local, espaços isolados por empresa, projetos, achados, filtros, ficha de cada achado, atualização de status, exportação CSV e importação de relatórios SARIF 2.1.0, Semgrep, Trivy, ZAP, Snyk, SonarQube, GuardDuty e Falco. A importação mostra uma prévia, limita cada operação a 200 resultados e deduplica por ferramenta, projeto, regra, local e título. A versão hospedada em `/beta/` está em validação e ainda não deve receber dados reais.

Ainda não funciona: execução automática de scanners, conectores diretos, equipes e convites, recuperação de senha na versão local, relatórios, faturamento e hospedagem de produção. Os nomes das ferramentas na interface indicam fontes possíveis, não conexões ativas.

## Executar localmente

Requer Node.js 20 ou superior. A versão local usa apenas módulos nativos; as dependências do projeto preparam a versão hospedada.

```bash
npm test
npm start
```

Abra `http://localhost:3000` para a página pública e `http://localhost:3000/app` para o painel. `PORT` muda a porta. O primeiro acesso ao painel mostra dados demonstrativos. Crie uma conta para ter um espaço vazio e persistente. Os dados ficam em `data.json`, ignorado pelo Git.

Para gerar a demonstração estática do GitHub Pages, rode `npm run build:demo`. O resultado fica em `docs/`, com dados fictícios e ações de escrita desativadas. Essa demonstração não é a aplicação com contas.

`npm run build:hosted` gera a beta hospedada em `docs/beta/`. O cliente usa Supabase Auth e tabelas com RLS por proprietário. A chave no bundle é pública e não concede acesso anônimo às tabelas. O esquema versionado está em `supabase/schema.sql`. O cadastro hospedado ainda precisa de validação completa com uma conta confirmada e teste entre duas contas.

O vídeo curto em `demo-video/scorpion-demo.mp4` usa capturas reais dessa demonstração, sem dados de clientes e sem áudio. O roteiro e as capturas estão em `demo-video/`.

O logotipo escolhido está em `assets/logo-concept.png`. `npm run build:brand` copia essa imagem para `assets/brand-mark.png`, usada no site, painel e vídeo. O nome comercial ainda é provisório.

## Importar SARIF

Em **Achados → Importar relatório**, selecione um projeto e um arquivo de até 1,8 MB. Os formatos aceitos estão na [matriz de integrações](docs/integracoes.md). Os adaptadores preservam a severidade e a categoria quando disponíveis. Para SARIF genérico, `error` vira alta, `warning` vira média e os demais viram baixa. Revise a classificação antes de tomar decisões: a severidade técnica não equivale necessariamente ao risco de negócio.

Esta integração **recebe arquivos gerados por scanners autorizados**. O produto não inicia varreduras, não acessa repositórios ou redes e não possui conexão com APIs comerciais dessas ferramentas. Campos de evidência e valores de segredos do Trivy não são copiados para o achado; ainda assim, não carregue relatórios sensíveis nesta beta.

O botão **Exportar CSV** baixa apenas os achados visíveis após os filtros. A exportação neutraliza células que poderiam ser interpretadas como fórmulas por planilhas.

## API

| Método | Rota | Uso |
| --- | --- | --- |
| GET | `/api/bootstrap` | Estado da conta ou demonstração |
| POST | `/api/auth/register` | Criar empresa e proprietário |
| POST | `/api/auth/login` | Entrar |
| POST | `/api/auth/logout` | Sair |
| POST | `/api/projects` | Criar projeto |
| POST | `/api/findings` | Registrar achado |
| PATCH | `/api/findings/:id` | Atualizar status |
| POST | `/api/import/sarif` | Importar SARIF |

As rotas de alteração exigem sessão. A API usa cookie `HttpOnly` e `SameSite=Lax`, hash de senha com `scrypt`, limitação básica de tentativas de login e escopo por organização. Os testes cobrem isolamento entre empresas, bloqueio de alterações na demo e deduplicação SARIF.

## Limites de segurança

**Não exponha esta versão à internet nem carregue dados sensíveis de clientes.** O arquivo JSON local não é banco transacional nem fornece backup, alta disponibilidade ou criptografia em repouso gerenciada. Ainda faltam verificação de email, recuperação de conta, proteção contra abuso em múltiplas instâncias, gerenciamento de sessões, políticas de retenção, logs operacionais e revisão independente. A trilha de auditoria é interna, sem visualização ou exportação.

Veja [ROADMAP.md](ROADMAP.md) para os critérios de lançamento e [SECURITY.md](SECURITY.md) para reportar falhas. Contribuições são bem-vindas conforme [CONTRIBUTING.md](CONTRIBUTING.md).
