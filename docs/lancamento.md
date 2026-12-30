# Plano de lançamento

**Demonstração pública:** https://trabalhogh.github.io/scorpion-web-security/
**Código:** https://github.com/TrabalhoGh/scorpion-web-security
**Vídeo demonstrativo:** https://trabalhogh.github.io/scorpion-web-security/demo.mp4

## Posicionamento

**Promessa atual:** um lugar para organizar achados de segurança, projetos e prioridades.

**Não prometer ainda:** varredura automática, proteção contínua, conformidade certificada ou integração direta com ferramentas. A imagem original lista competências e ferramentas; ela não significa que todas já estão integradas.

### Três públicos

| Público | Dor inicial | Demonstração relevante | Próximo recurso necessário |
| --- | --- | --- | --- |
| PME de tecnologia | Falta de visão dos riscos abertos | Painel, projeto e triagem de achados | Integração simples com repositório e scanner |
| Consultoria | Resultados espalhados entre clientes | Organização por projeto | Organizações clientes, equipes e relatórios separados |
| Equipe de segurança maior | Triagem sem contexto e acompanhamento difícil | Filtros, status, SARIF | SSO, papéis, SLA, auditoria e conectores |

## Demonstração de cinco minutos

1. Abra a landing page e explique que o painel inicial usa dados de exemplo.
2. Mostre os indicadores, severidades e a lista de achados.
3. Filtre por risco alto e mostre os controles cobertos.
4. Explique o fluxo real em uma conta de teste: criar projeto, registrar achado, mudar status.
5. Importe um arquivo SARIF de teste autorizado e mostre a deduplicação.
6. Encerre com o roteiro: banco gerenciado, equipes, conectores e beta.

Nunca use dados de clientes na demonstração pública. Em vídeo ou captura, mantenha a identificação “demonstração” visível.

## Material para publicação do código

### Anúncio curto

> Estou construindo o Scorpion Web Security, uma central para organizar achados de segurança por projeto e prioridade. A primeira versão já tem demo, contas separadas por empresa e importação SARIF. O produto ainda está em desenvolvimento; o código está público para receber feedback técnico de PMEs, consultorias e equipes de segurança.

### Post técnico

> Um problema recorrente em AppSec é transformar resultados de ferramentas em trabalho de correção. Comecei o Scorpion Web Security por esse fluxo: projeto → achado → severidade → status. O protótipo aceita SARIF 2.1.0 e separa os dados por empresa. Ainda não há conectores automáticos nem ambiente de produção para dados sensíveis. O código está público para revisão e contribuições.

### Convite para entrevistas

> Estou pesquisando como equipes acompanham vulnerabilidades depois que o scanner gera o relatório. Procuro conversar com uma PME de tecnologia, uma consultoria de segurança e uma equipe AppSec maior. A conversa é sobre o fluxo de trabalho; não preciso de dados ou relatórios reais.

## Sequência recomendada

1. Publicar o repositório com README, licença escolhida, CI e aviso de estágio de desenvolvimento.
2. Publicar uma demonstração **sem dados de clientes** e com indicação visível de dados fictícios.
3. Realizar entrevistas com os três públicos e registrar os problemas frequentes.
4. Fechar o escopo do beta com base nas entrevistas.
5. Migrar para infraestrutura gerenciada e cumprir os critérios de segurança de [ROADMAP.md](../ROADMAP.md) antes de abrir cadastro público.

## Métricas iniciais

- Entrevistas concluídas por público.
- Pessoas que chegam ao painel demonstrativo.
- Porcentagem que entende o fluxo em menos de cinco minutos.
- Repositórios interessados em contribuição ou piloto.
- Problemas de segurança e usabilidade encontrados antes do beta.
