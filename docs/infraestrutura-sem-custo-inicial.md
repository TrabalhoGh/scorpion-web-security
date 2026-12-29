# Caminho de infraestrutura sem custo inicial

O objetivo é **começar sem cobrança**, usando limites gratuitos e sem contratar domínio no primeiro momento. Isso não garante custo zero em escala nem torna o protótipo atual apto a receber dados de clientes.

| Necessidade | Caminho inicial | Limite/observação |
| --- | --- | --- |
| Código público | GitHub Free | GitHub Actions em repositórios públicos com runners padrão não cobra minutos; confira [documentação oficial](https://docs.github.com/en/billing/concepts/product-billing/github-actions). |
| Landing e demo estática | Cloudflare Pages/Workers Free | O plano gratuito de Workers anuncia 100 mil requisições por dia; confira [preços oficiais](https://www.cloudflare.com/plans/developer-platform-pricing/). |
| URL inicial | Subdomínio fornecido pelo provedor | Evita compra de domínio no começo. Um domínio próprio terá custo, se escolhido depois. |
| Dados do beta | D1 ou outro banco gerenciado com plano gratuito | Exige migração do armazenamento local, backups e testes de limites antes do uso real. |
| Email | Sem envio automatizado na fase de demonstração | Cadastro público real exige verificação e recuperação de conta; escolher um serviço com limites adequados depois. |

Antes de ativar cobrança em qualquer provedor, configure limites e alertas de uso. Teste os limites atuais no momento do provisionamento, pois planos mudam. Se o uso ou os requisitos de clientes excederem o plano gratuito, o produto precisará de receita ou investimento operacional.
