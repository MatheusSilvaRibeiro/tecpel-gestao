# Arquitetura

## Gestão de usuários

O módulo `users` permite ao ADMIN criar e administrar contas e redefinir senhas. Qualquer usuário autenticado pode trocar a própria senha informando a senha atual. O serviço impede auto-bloqueio e preserva ao menos um ADMIN ativo; hashes nunca são retornados pela API.

## Produção e operação

A implantação de referência usa Nginx para servir a SPA e encaminhar `/api` ao Express, ambos em rede Docker interna com PostgreSQL. Banco e uploads possuem volumes separados. Migrations e bootstrap do primeiro ADMIN são comandos explícitos e não fazem parte do startup da aplicação. `/health` mede liveness e `/ready` confirma acesso ao banco. Consulte [DEPLOYMENT.md](DEPLOYMENT.md).

## Relatórios operacionais

O módulo `reports` é um read model independente. O PostgreSQL executa filtros, agregações, ordenação e paginação; o serviço aplica a visibilidade ADMIN/VENDEDOR e gera CSV. Datas `YYYY-MM-DD` são dias civis completos em `America/Sao_Paulo`.

Dashboard é a visão rápida atual; Analytics produz indicadores e insights; Reports oferece conferência histórica e exportação. O CSV usa UTF-8 com BOM, delimitador ponto e vírgula e escaping seguro para Excel brasileiro. XLSX e PDF ficam fora desta entrega.

## Auditoria de negócio

O módulo `audit` registra eventos administrativos relevantes no `AuditLog`. `AuditService` centraliza sanitização defensiva, cálculo de diferenças e persistência; as operações de produto, estoque manual, venda e compra registram o evento dentro da mesma transação PostgreSQL. Dessa forma, a alteração e seu histórico confirmam ou falham juntas.

As consultas usam `AuditRepository`, filtros executados no banco e paginação obrigatória. Apenas ADMIN acessa `/audit`; ações realizadas por VENDEDOR continuam sendo registradas. Auditoria representa histórico de negócio e não substitui logs técnicos, observabilidade ou diagnóstico. Consulte o [ADR 0009](adr/0009-business-audit-trail.md).

## Analytics e insights

O módulo `analytics` é um modelo de leitura separado dos fluxos transacionais. `AnalyticsRepository` executa agregações no PostgreSQL; `AnalyticsService` aplica visibilidade por papel e produz insights determinísticos. Dashboard e produto consomem esses contratos sem mover regras para vendas ou compras. Consulte o [ADR 0008](adr/0008-analytics-read-model.md).

## Compras e rastreabilidade de estoque

O módulo `purchases` separa rotas, casos de uso, contrato de persistência e implementação Prisma. A criação usa transação serializável, calcula valores com `Decimal` e liga cada item a uma movimentação `ENTRY` por `purchaseItemId`.

O último custo usa `purchaseDate` e `createdAt` como desempate e nunca recalcula custos ou lucros de vendas antigas. Consulte o [ADR 0007](adr/0007-purchases-as-stock-entry-origin.md).

## Visão geral

O TecPel Gestão é um monorepo TypeScript gerenciado por pnpm. Ele separa a aplicação web, a API HTTP e a persistência relacional. O backend possui autenticação modular; os demais módulos de negócio ainda serão implementados.

```mermaid
flowchart LR
    U[Usuário] -->|HTTP| F[Frontend<br/>React + Vite]
    F -->|JSON sobre HTTP| B[Backend<br/>Express + TypeScript]
    B -->|Prisma Client| P[(PostgreSQL)]
    D[Docker Compose] -. orquestra .-> F
    D -. orquestra .-> B
    D -. orquestra .-> P
```

## Componentes atuais

### Frontend

O diretório `frontend/` contém a SPA em React, compilada pelo Vite. React Router controla as rotas públicas e protegidas. TanStack Query mantém `/auth/me` como fonte de verdade da sessão; login e logout atualizam o mesmo cache. A camada `services/` centraliza chamadas HTTP com `credentials: 'include'`. Tailwind CSS sustenta a camada visual. O frontend não lê o JWT, não acessa o banco e não persiste o token localmente.

### Backend

O diretório `backend/` contém a API Express. `src/app.ts` compõe middlewares, rotas, dependências e tratamento centralizado de erros; `src/server.ts` inicia o servidor; `src/config/` valida configurações de ambiente com Zod. Os módulos `src/modules/auth/`, `products/` e `stock/` separam HTTP, casos de uso e contratos de persistência. Implementações Prisma não ficam nos controllers.

### Banco de dados

PostgreSQL é o banco relacional e Prisma é o ponto de acesso da aplicação. O schema contém usuários, produtos e movimentações rastreáveis de estoque; alterações são versionadas por migrations. Preços e custos usam `Decimal(10,2)` e são expostos na API como strings decimais, evitando representação monetária por ponto flutuante.

### Docker

O Docker Compose organiza três serviços: `frontend`, `backend` e `postgres`. Health checks controlam a prontidão e volumes preservam os dados locais do PostgreSQL e permitem atualização do código durante o desenvolvimento.

### Imagens de produtos

Uploads JPEG, PNG e WebP de até 5 MB são validados por MIME e assinatura do arquivo. O backend gera nomes UUID, salva em `backend/uploads/products/`, serve `/uploads/products` estaticamente e persiste somente `imageUrl`. Substituir uma imagem atualiza a referência; a remoção automática do arquivo anterior foi adiada para evitar acoplar compensações de arquivo e banco nesta milestone.

## Fluxo HTTP

1. O navegador carrega a aplicação React.
2. O frontend envia requisições HTTP para a API configurada em `VITE_API_URL`.
3. O Express recebe a requisição, aplica os middlewares e encaminha para a rota adequada.
4. Regras de aplicação são executadas em serviços ou casos de uso.
5. O acesso aos dados ocorre por implementações de persistência baseadas no Prisma.
6. A API devolve uma resposta JSON e o frontend atualiza a interface.

## Organização das pastas

```text
tecpel-gestao/
├── backend/
│   ├── prisma/          # schema, migrations e seed
│   ├── src/             # API e configuração
│   └── tests/           # testes automatizados do backend
├── frontend/
│   └── src/             # aplicação React, páginas, componentes e utilitários
├── docs/
│   └── adr/             # documentação e registros de decisão
├── .codex/              # contexto e guias para desenvolvimento assistido
└── .github/             # CI, templates e propriedade do código
```

## Responsabilidades das camadas futuras

- **Apresentação:** páginas e componentes; exibe estado e coleta interação.
- **Cliente da API:** centraliza chamadas HTTP, contratos e tratamento técnico de respostas.
- **HTTP:** rotas, controllers, validação de entrada e códigos de resposta.
- **Aplicação:** coordena casos de uso sem depender de Express ou da interface.
- **Domínio:** concentra entidades e regras de negócio validadas.
- **Infraestrutura:** implementa persistência, Prisma e integrações externas.

As camadas devem ser criadas incrementalmente quando houver necessidade real, conforme o [ADR 0002](adr/0002-project-structure.md).

## Autenticação

O login usa `username` e senha verificada com bcrypt (cost factor 12). A API emite JWT com apenas o identificador no `sub`, expiração inicial de 8 horas e armazenamento exclusivo em cookie HttpOnly. O middleware valida token, existência e estado ativo do usuário em cada acesso protegido. Não há refresh token ou blacklist nesta fase. Consulte o [ADR 0003](adr/0003-auth-strategy.md).

No navegador, o acesso a `/dashboard` aguarda a restauração da sessão antes de decidir qualquer redirecionamento. Uma resposta 401 em `/auth/me` representa ausência de sessão e leva a `/login`; uma sessão válida impede permanência no login. O logout limpa a query `['auth', 'session']` mesmo quando a sessão remota já expirou.
