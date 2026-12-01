# Política de segurança

## Versões suportadas

Durante a fase inicial de produção, somente a versão estável mais recente recebe correções de segurança.

| Versão | Suporte |
| ------ | ------- |
| 1.x    | Sim     |
| < 1.0  | Não     |

## Como reportar uma vulnerabilidade

Não abra uma issue pública com credenciais, dados pessoais, tokens ou detalhes que facilitem exploração. Use **Security > Report a vulnerability** no repositório GitHub para enviar um aviso privado. Inclua, quando possível:

- descrição e impacto observado;
- passos mínimos para reprodução;
- versão ou commit afetado;
- evidências sem dados sensíveis;
- sugestão de correção, se houver.

O recebimento será confirmado assim que possível. A análise informará se o problema foi aceito, o plano de correção e quando a divulgação coordenada poderá ocorrer.

## Controles da versão 1.0

- autenticação por JWT em cookie HttpOnly, Secure e SameSite=Strict em produção;
- algoritmo JWT explicitamente permitido no emissor e no verificador;
- autorização por perfil aplicada no backend;
- limitação de tentativas na rota de login;
- CORS restrito à origem configurada;
- headers de segurança na API e na SPA;
- validação de entrada e de conteúdo real dos uploads;
- banco sem porta pública no Compose de produção;
- auditoria atômica das operações críticas;
- segredos fornecidos por ambiente e nunca incluídos na imagem.

TLS, HSTS, firewall, proteção volumétrica, monitoramento e rotação de segredos devem ser configurados na plataforma de hospedagem conforme [o guia de deploy](docs/DEPLOYMENT.md).
