# Checklist da versão 1.0

## Release candidate

- [x] CI da release candidate verde.
- [x] Testes backend, frontend, PostgreSQL e Playwright verdes.
- [x] Fluxos críticos validados em desktop e viewport mobile pelo Playwright.
- [x] Homologação manual da nova navegação, produtos, vendas e contas.
- [x] Imagens finais de backend e frontend construídas.
- [x] Banco vazio criado pelas migrations oficiais do Prisma.
- [x] Bootstrap seguro do primeiro ADMIN validado.
- [x] Smoke test local da stack de produção aprovado.
- [x] Versão pública confirmada como `1.0.0` em `/health`.

## Publicação no GitHub

- [x] Sprint 11 e ajustes finais integrados à `develop`.
- [ ] Release 1.0 integrada à `main`.
- [ ] Tag anotada `v1.0.0` criada no commit aprovado da `main`.
- [ ] GitHub Release publicada a partir do `CHANGELOG.md`.

## Deploy externo

- [ ] Plataforma/servidor e região definidos.
- [ ] Domínio e HTTPS configurados.
- [ ] Secrets exclusivos de produção configurados fora do Git.
- [ ] Volumes persistentes de banco e uploads configurados.
- [ ] Primeiro ADMIN criado e variáveis temporárias removidas.
- [ ] Backup inicial armazenado fora do servidor.
- [ ] Restore validado em banco temporário.
- [ ] Smoke test e verificação manual pós-deploy concluídos.

Merge, tag e deploy exigem aprovação explícita do responsável.
