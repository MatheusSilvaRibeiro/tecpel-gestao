# TecPel Gestão

> Relatórios operacionais permitem consultar vendas, compras e movimentações por período e exportar CSV UTF-8 compatível com Excel. Custos, lucros e compras permanecem exclusivos de ADMIN.

> O Histórico de Atividades registra operações relevantes de produto, estoque, venda e compra com usuário, data e alterações. A consulta é exclusiva para ADMIN, paginada e não substitui logs técnicos da aplicação.

> Analytics transforma vendas, compras e estoque em rankings, margem ponderada, capital investido, alertas e séries de 30 dias. O backend remove custos, lucros, capital e margens das respostas para VENDEDOR.

> Compras são o fluxo administrativo principal de entrada de mercadoria. A API calcula os valores e gera as entradas de estoque na mesma transação; dados de custo são exclusivos do ADMIN.

Sistema web responsivo para gestão de perfumes e cremes da TecPel. O MVP abrangerá produtos, estoque, vendas, lucro real, dashboard e histórico.

Versão candidata `1.0.0`: o MVP inclui também compras, analytics, auditoria, relatórios e gestão de usuários ADMIN/VENDEDOR.

## Produtos e estoque

Usuários autenticados acessam `/products`. ADMIN pode cadastrar, editar, desativar e movimentar estoque; VENDEDOR possui acesso somente de consulta. Entradas e ajustes formam o saldo rastreável, sem armazenar uma quantidade duplicada no produto.

## Início rápido com Docker

```bash
cp .env.example .env
docker compose up --build
```

Depois que os serviços estiverem saudáveis:

- Aplicação: http://localhost:5173
- API: http://localhost:3333
- Saúde da API: http://localhost:3333/health

Para encerrar, use `docker compose down`. Os dados do PostgreSQL permanecem no volume `postgres_data`.

## Produção local

A stack de produção usa imagens compiladas, Nginx, rede interna e volumes dedicados. O fluxo completo de configuração, migrations, primeiro ADMIN, backup, restore, atualização e rollback está em [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Ela prepara uma implantação, mas não realiza deploy externo.

Antes do primeiro acesso autenticado, aplique a migration e execute o seed idempotente:

```bash
docker compose exec backend pnpm --filter @tecpel/backend prisma:deploy
docker compose exec backend pnpm --filter @tecpel/backend prisma:seed
```

O seed cria o administrador de desenvolvimento definido no `.env.example`. Troque a senha e o `JWT_SECRET` em qualquer ambiente compartilhado ou de produção.

## Desenvolvimento local

```bash
pnpm install
pnpm --filter @tecpel/backend prisma:generate
pnpm dev
```

## Autenticação da API

- `POST /auth/login`: recebe `username` e `password` e cria um cookie JWT HttpOnly.
- `GET /auth/me`: retorna o usuário da sessão válida.
- `POST /auth/logout`: remove o cookie de autenticação.

O cliente web deve enviar requests com credenciais. O token não é retornado no body e não deve ser salvo em `localStorage`.

## Autenticação no frontend

A rota `/login` autentica pela API e o cookie HttpOnly permanece sob controle do navegador. A sessão é restaurada por `/auth/me` e mantida no cache do TanStack Query, sem armazenar JWT em `localStorage` ou `sessionStorage`.

- `/login`: rota pública exclusiva para usuários sem sessão.
- `/dashboard`: rota protegida com indicadores operacionais e financeiros conforme o papel.
- Logout: encerra a sessão remota, limpa o cache local e retorna ao login.

Para executar os testes do fluxo de autenticação no frontend:

```bash
pnpm --filter @tecpel/frontend test
```

## Testes de integração

A suíte de integração usa Testcontainers para iniciar um PostgreSQL 17 isolado e descartável, aplica a migration real e valida Prisma, persistência, autenticação e seed. Docker deve estar em execução.

```bash
pnpm --filter @tecpel/backend test:integration
```

O banco de desenvolvimento não é acessado. O container e seus dados são removidos automaticamente ao final da suíte.

Consulte [CONTRIBUTING.md](CONTRIBUTING.md) para os comandos e padrões do projeto. A visão do MVP está em [docs/vision.md](docs/vision.md) e as decisões técnicas em [docs/architecture.md](docs/architecture.md).
