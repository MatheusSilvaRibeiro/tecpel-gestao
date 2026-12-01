# Changelog

Todas as alterações relevantes deste projeto serão documentadas neste arquivo.

O formato segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto utiliza [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [1.0.0] - 2026-12-01

### Adicionado

- Autenticação por cookie JWT HttpOnly e autorização ADMIN/VENDEDOR.
- Gestão de usuários, troca e redefinição segura de senha.
- Produtos com imagens e estoque baseado em movimentações.
- Compras com entrada automática de estoque.
- Vendas transacionais com múltiplos itens e baixa automática.
- Custo médio ponderado e lucro histórico congelado por item.
- Dashboard, analytics, insights e relatórios CSV.
- Auditoria atômica de operações relevantes.
- Interface responsiva para desktop e celular.
- Testes unitários, frontend, PostgreSQL/Testcontainers e Playwright.
- Stack Docker de desenvolvimento e produção.
- Healthchecks, migrations, bootstrap de ADMIN, backup, restore e smoke test.

### Segurança

- Custos, lucros e capital financeiro filtrados no backend por perfil.
- Cookies de produção com `HttpOnly`, `Secure` e `SameSite=Strict`.
- Rate limit no login, Helmet, CORS restrito e erros sem dados sensíveis.

[1.0.0]: https://github.com/MatheusSilvaRibeiro/tecpel-gestao/releases/tag/v1.0.0
