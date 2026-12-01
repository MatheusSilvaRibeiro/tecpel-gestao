# TecPel Gestão

[![CI](https://github.com/MatheusSilvaRibeiro/tecpel-gestao/actions/workflows/ci.yml/badge.svg)](https://github.com/MatheusSilvaRibeiro/tecpel-gestao/actions/workflows/ci.yml)
![Version](https://img.shields.io/badge/version-1.0.0-f59e0b)
![Node](https://img.shields.io/badge/Node.js-22-43853d)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)

Sistema web responsivo para centralizar a operação de uma loja de perfumes e cremes. O TecPel Gestão transforma compras, estoque e vendas em informações confiáveis sobre faturamento, custo e lucro real.

> Status: versão `1.0.0` validada para release. O deploy público será documentado aqui quando o ambiente externo estiver ativo.

## O problema

Pequenos negócios frequentemente controlam produtos, entradas e vendas em anotações ou planilhas separadas. Isso dificulta responder perguntas simples: quanto existe em estoque, qual foi o custo real, quais produtos geram lucro e quem realizou uma alteração.

O TecPel substitui esses controles dispersos por um fluxo rastreável:

```text
Compra → Entrada de estoque → Venda → Baixa de estoque → Resultado e auditoria
```

## Principais recursos

- Autenticação com JWT em cookie HttpOnly e perfis `ADMIN` e `VENDEDOR`.
- Cadastro de produtos com imagem, categoria, preço e status.
- Estoque calculado exclusivamente por movimentações rastreáveis.
- Compras transacionais com entrada automática de mercadoria.
- Vendas com múltiplos itens, baixa automática e validação de saldo.
- Custo médio ponderado congelado no momento da venda.
- Cálculo de faturamento, custo e lucro histórico.
- Dashboard operacional e analytics com insights determinísticos.
- Relatórios por período e exportação CSV compatível com Excel.
- Histórico de atividades atômico com as operações de negócio.
- Gestão de equipe, redefinição e troca segura de senha.
- Interface responsiva orientada a operações rápidas.

## Decisões que diferenciam o projeto

### Consistência financeira

O estoque não é um campo editado diretamente. Cada compra, venda, entrada ou ajuste cria uma movimentação. Vendas armazenam o custo vigente no momento da operação, impedindo que compras futuras alterem o lucro do passado.

### Atomicidade

Venda, itens, baixa de estoque e auditoria são persistidos na mesma transação PostgreSQL. Se uma etapa falhar, toda a operação é revertida.

### Autorização no backend

Custos, lucros, capital investido e compras são removidos das respostas destinadas a vendedores. A segurança não depende de esconder componentes no frontend.

### Operação preparada

A stack de produção usa imagens compiladas, Nginx, rede interna, healthchecks, volumes persistentes, migrations explícitas, bootstrap seguro do primeiro administrador e scripts de backup, restore e smoke test.

## Arquitetura

```text
Browser
  └── Nginx: SPA + proxy /api
        └── Express + TypeScript
              ├── Casos de uso e regras de negócio
              ├── Prisma
              └── PostgreSQL
```

O frontend consome exclusivamente a API HTTP. Controllers tratam HTTP, serviços coordenam regras e repositórios isolam persistência e agregações. Decisões importantes estão registradas em [ADRs](docs/adr/).

## Stack

| Camada    | Tecnologias                                                                              |
| --------- | ---------------------------------------------------------------------------------------- |
| Frontend  | React 19, TypeScript, Vite, Tailwind CSS, TanStack Query, React Hook Form, Zod, Recharts |
| Backend   | Node.js 22, Express 5, TypeScript, Zod, Prisma                                           |
| Dados     | PostgreSQL 17                                                                            |
| Qualidade | Vitest, Supertest, Testing Library, Playwright, Testcontainers                           |
| Operação  | Docker, Docker Compose, Nginx, GitHub Actions                                            |

## Execução local

Requisitos: Docker Desktop ou Docker Engine com Compose v2.

```bash
git clone https://github.com/MatheusSilvaRibeiro/tecpel-gestao.git
cd tecpel-gestao
docker compose up --build
```

Quando os healthchecks estiverem saudáveis:

- Aplicação: http://localhost:5173
- API: http://localhost:3333
- Healthcheck: http://localhost:3333/health

Credenciais exclusivas do ambiente de desenvolvimento:

```text
usuário: admin
senha: Admin@123
```

Nunca utilize essas credenciais ou o seed de desenvolvimento em produção.

## Desenvolvimento sem Docker

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm --filter @tecpel/backend prisma:generate
pnpm dev
```

## Qualidade

```bash
pnpm lint
pnpm --filter @tecpel/backend test
pnpm --filter @tecpel/frontend test
pnpm --filter @tecpel/backend test:integration
pnpm test:e2e
pnpm build
```

A CI executa lint, testes unitários, testes frontend, integração PostgreSQL com Testcontainers, builds, validação das imagens de produção e fluxos E2E em desktop e celular.

## Produção

O fluxo completo está em [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Em resumo:

1. configure secrets e origem HTTPS em `.env.production`;
2. construa as imagens de produção;
3. inicie o PostgreSQL;
4. execute `prisma migrate deploy` pelo profile `tools`;
5. crie o primeiro administrador com `bootstrap:admin`;
6. inicie backend e frontend;
7. execute o smoke test e valide backup/restore.

O PostgreSQL não publica porta na stack de produção. HTTPS e certificados devem ser fornecidos pelo proxy ou pela plataforma de hospedagem.

## Documentação

- [Visão do produto](docs/vision.md)
- [Arquitetura](docs/architecture.md)
- [Regras de negócio](docs/business-rules.md)
- [Padrões de desenvolvimento](docs/standards.md)
- [Deploy e operação](docs/DEPLOYMENT.md)
- [Política de segurança](SECURITY.md)
- [Checklist de release](docs/RELEASE_CHECKLIST.md)
- [Como contribuir](CONTRIBUTING.md)
- [Changelog](CHANGELOG.md)

## Autor

Desenvolvido por [Matheus Silva Ribeiro](https://github.com/MatheusSilvaRibeiro) como projeto de estudo aplicado em arquitetura full stack, consistência transacional, segurança e experiência operacional.

## Licença

Este repositório ainda não declara uma licença de uso. Todos os direitos permanecem com o autor até que uma licença seja adicionada explicitamente.
