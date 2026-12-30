# Integrações e cobertura

O produto recebe relatórios de ferramentas que a empresa executou em sistemas autorizados. Nenhuma varredura é disparada pela plataforma. O limite atual é 1,8 MB por arquivo; a beta hospedada processa até 200 resultados por importação.

| Área da imagem de referência | Ferramenta ou conceito | Estado atual |
| --- | --- | --- |
| Código e dependências | Semgrep | Importação de JSON nativo e SARIF |
| Código e dependências | Trivy | Importação de JSON nativo e SARIF |
| Código e dependências | SonarQube | Importação do JSON de `api/issues/search`, apenas questões de segurança |
| Código e dependências | Snyk | Importação de JSON de vulnerabilidades; Snyk Code também pode usar SARIF |
| Código e dependências | Dependabot | Sem importação nativa; SARIF apenas por conversão externa |
| Testes dinâmicos | OWASP ZAP | Importação do relatório JSON tradicional |
| Testes dinâmicos | Burp Suite, Metasploit, Nmap | Sem integração nativa |
| Segredos e acessos | Vault, AWS Secrets Manager, IAM, OAuth2/OpenID | Sem integração nativa; achados de segredos do Trivy podem ser importados |
| Nuvem e contêineres | Falco | Importação de eventos JSON ou JSON Lines; sem coleta contínua |
| Nuvem e contêineres | AWS GuardDuty | Importação de finding JSON exportado; sem conexão com a conta AWS |
| Nuvem e contêineres | Wiz, Prisma Cloud | Sem integração nativa; vulnerabilidades e configurações do Trivy podem ser importadas |
| Linguagens e scripts | Python, Go, Bash, YAML | A plataforma não executa automações dessas linguagens |
| Padrões e conceitos | OWASP Top 10, Zero Trust, LGPD/GDPR, TLS/AES | Referências de trabalho; sem certificação, auditoria legal ou avaliação automática |

## Formatos aceitos

- **SARIF 2.1.0**: relatório genérico. O nível SARIF é convertido para uma severidade inicial.
- **Semgrep JSON**: usa regra, mensagem, arquivo, linha e severidade do resultado.
- **Trivy JSON**: aceita vulnerabilidades, configurações incorretas e possíveis segredos. O valor do segredo não é armazenado.
- **OWASP ZAP JSON tradicional**: usa alerta, código de risco e URI de cada instância.
- **Snyk JSON**: usa identificador, título, pacote e severidade de vulnerabilidades.
- **SonarQube issues JSON**: aceita a resposta do endpoint `api/issues/search` e filtra questões de segurança. Questões de estilo e bugs sem impacto de segurança ficam fora.
- **AWS GuardDuty JSON**: aceita um finding ou uma lista; mapeia a severidade numérica conforme as faixas da AWS.
- **Falco JSON / JSON Lines**: usa regra, prioridade, host e identificador de contêiner. O texto detalhado do evento e linhas de comando não são copiados.

Os achados são deduplicados por projeto, ferramenta, regra, local e título. Importar um arquivo novamente não atualiza ou fecha automaticamente achados existentes. Um relatório vazio não prova ausência de vulnerabilidades.

## Referências dos formatos

- [Semgrep: JSON e SARIF](https://docs.semgrep.dev/semgrep-appsec-platform/json-and-sarif)
- [Semgrep Community Edition: saída JSON](https://docs.semgrep.dev/customize-semgrep-ce)
- [Trivy: formatos de relatório](https://trivy.dev/docs/latest/guide/configuration/reporting/)
- [OWASP ZAP: relatório JSON tradicional](https://www.zaproxy.org/docs/desktop/addons/report-generation/report-traditional-json/)
- [Snyk CLI: resultados JSON e SARIF](https://docs.snyk.io/developer-tools/snyk-cli/scan-and-maintain-projects-using-the-cli/snyk-cli-for-snyk-code/view-snyk-code-cli-results)
- [SonarQube: recuperação de questões](https://docs.sonarsource.com/sonarqube-server/user-guide/issues/retrieving)
- [AWS GuardDuty: formato e severidade](https://docs.aws.amazon.com/guardduty/latest/ug/guardduty_finding-format.html)
- [Falco: saída JSON](https://falco.org/docs/concepts/outputs/channels/)

## Próximas integrações

1. Coleta autenticada e programada de SARIF por projeto, com tokens de escopo mínimo e rotação.
2. Histórico de importações, prévia dos resultados e tratamento de erros por item.
3. Conectores diretos somente após equipe, papéis, trilha de auditoria visível e revisão de segurança.

Serviços comerciais da imagem podem exigir licenças pagas. O projeto não depende deles para funcionar com custo inicial zero.
