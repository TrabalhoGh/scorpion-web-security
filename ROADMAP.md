# Roteiro para lançamento

## Fase 1 — Base verificável (em andamento)

- [x] Landing page e demonstração identificada
- [x] Contas e isolamento lógico por empresa
- [x] Projetos, achados, filtros e status
- [x] Importação SARIF com deduplicação básica
- [x] Testes de isolamento e autorização da API
- [ ] Revisão visual e acessibilidade em desktop e mobile
- [ ] Testes de interface ponta a ponta

## Fase 2 — Beta com dados reais

- [ ] Migrar persistência para banco transacional gerenciado, com migrações e backups
- [ ] Verificação de email, recuperação de conta e gestão de sessões
- [ ] Equipes, papéis e convites; consultorias com clientes separados
- [ ] Rate limit distribuído, proteção antiabuso, observabilidade e alertas
- [ ] Importação de formatos adicionais e validação robusta de severidade
- [ ] Exportação de dados, retenção e exclusão de conta
- [ ] Política de privacidade e termos revisados para a operação real
- [ ] Testes de segurança independentes e plano de resposta a incidentes

## Fase 3 — Produto comercial

- [ ] Integrações autorizadas com GitHub, Snyk, Semgrep, Trivy e nuvem
- [ ] Fluxos de triagem, responsáveis, SLAs e relatórios
- [ ] Medição de uso, planos e faturamento
- [ ] Pilotos com uma PME, uma consultoria e uma equipe de segurança maior
- [ ] Preços definidos a partir dos pilotos e do custo real de operação

**Critério de publicação:** o código aberto pode ser publicado antes do beta. A aplicação com cadastro público e dados de clientes só deve ser publicada depois dos itens de segurança da Fase 2.
