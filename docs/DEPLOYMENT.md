# Deploy e operação

## Auditoria inicial

Antes desta sprint, o Compose era exclusivamente de desenvolvimento: publicava o PostgreSQL, montava código-fonte, iniciava Vite e executava migration e seed automaticamente. O seed possuía credencial padrão; uploads dependiam de bind mount local; não havia Compose de produção, readiness do banco, encerramento gracioso, rate limit no login, logs HTTP estruturados, backup/restore ou validação das imagens na CI. A imagem final do backend também carregava a árvore de dependências de desenvolvimento. Helmet, cookie HttpOnly, CORS por origem, validação Zod parcial, migrations Prisma e healthcheck já estavam saudáveis e foram preservados.

## Topologia

```text
Internet -> HTTPS/reverse proxy -> Nginx (SPA + /api) -> Express -> PostgreSQL
                                      |                    |
                                      |                    +-> postgres_data
                                      +-----------------------> product_uploads
```

HTTPS e certificados pertencem ao proxy/provedor externo. `TRUST_PROXY_HOPS=1` é adequado quando existe exatamente um proxy confiável entre cliente e Express; ajuste somente conforme a topologia real. O PostgreSQL não publica porta no Compose de produção. HSTS deve ser configurado no proxy que encerra TLS somente depois de confirmar que o domínio e os subdomínios relevantes operam exclusivamente por HTTPS.

## Antes do primeiro deploy

- Instale Docker Engine/Desktop com Compose v2.
- Copie `.env.example` para `.env.production`, remova as variáveis exclusivas de desenvolvimento e defina `POSTGRES_DB`, `POSTGRES_USER`, uma senha exclusiva, `DATABASE_URL` apontando para o host `postgres` (aplique URL encoding às credenciais), `JWT_SECRET` aleatório com ao menos 32 caracteres, `CORS_ORIGIN`, `APP_VERSION` e a porta pública.
- Restrinja a leitura de `.env.production`; ele nunca deve ser versionado.
- Confirme espaço e estratégia externa para cópias de `postgres_data`, `product_uploads` e `backups/`.
- Configure domínio e HTTPS no reverse proxy quando a instalação for exposta à internet.

Valide a configuração sem subir serviços:

```powershell
docker compose --env-file .env.production -f docker-compose.prod.yml config --quiet
```

## Primeiro deploy

Migrations são um passo explícito e único. Produção usa `prisma migrate deploy`; nunca use `migrate dev` ou `db push`.

```powershell
docker compose --env-file .env.production -f docker-compose.prod.yml build
docker compose --env-file .env.production -f docker-compose.prod.yml up -d postgres
docker compose --env-file .env.production -f docker-compose.prod.yml --profile tools run --rm migrate
docker compose --env-file .env.production -f docker-compose.prod.yml up -d backend frontend
```

Crie o primeiro ADMIN apenas uma vez. Defina temporariamente as quatro variáveis `BOOTSTRAP_ADMIN_*` no ambiente ou no arquivo protegido, execute e remova-as em seguida. A senha exige 12 caracteres, não é impressa e o comando recusa execução quando já existe ADMIN.

```powershell
docker compose --env-file .env.production -f docker-compose.prod.yml --profile tools run --rm bootstrap-admin
```

Não execute `prisma:seed` em produção; o próprio seed recusa `NODE_ENV=production`.

## Deploy gerenciado: Neon, Render e Vercel

A implantação pública da v1 usa três responsabilidades separadas:

```text
Vercel (React/Vite) -> Render (Express/Prisma) -> Neon (PostgreSQL)
                                  |
                                  +-> Render Persistent Disk (uploads)
```

O projeto Neon `tecpel-gestao-prod` usa PostgreSQL 17 em `aws-us-east-2`. O serviço Render deve permanecer na região `ohio` para manter API e banco próximos. No Render Blueprint, `DATABASE_URL` recebe a conexão **pooled** usada pela aplicação e `MIGRATION_DATABASE_URL` recebe a conexão **direct** usada exclusivamente pelo `prisma migrate deploy`. Nunca versione essas URLs.

O arquivo `render.yaml` cria um serviço Docker pago porque o disco persistente não está disponível no plano gratuito. Antes de aplicar o Blueprint, revise o preço exibido pelo Render. Defina os secrets obrigatórios:

- `DATABASE_URL`: connection string pooled do Neon;
- `MIGRATION_DATABASE_URL`: connection string direct do Neon;
- `CORS_ORIGIN`: URL HTTPS exata gerada pela Vercel.

O Render gera `JWT_SECRET`, executa migrations antes de cada deploy, monitora `/ready` e monta o disco em `/app/backend/uploads`. Não execute o seed de desenvolvimento.

Na Vercel, importe a raiz do monorepo e mantenha as configurações de `vercel.json`. Cadastre:

- `VITE_API_URL`: URL HTTPS pública do serviço Render, sem barra final.

Enquanto Vercel e Render usam domínios provisórios diferentes, o backend utiliza cookie Secure com `SameSite=None`. Toda operação de escrita também valida o header `Origin` contra `CORS_ORIGIN`. Depois de configurar subdomínios próprios sob o mesmo domínio-base, altere `AUTH_COOKIE_SAME_SITE` no Render para `strict` e faça novo deploy.

Após o primeiro deploy do backend, crie o primeiro ADMIN pelo Shell do Render, fornecendo temporariamente `BOOTSTRAP_ADMIN_NAME`, `BOOTSTRAP_ADMIN_USERNAME`, `BOOTSTRAP_ADMIN_EMAIL` e `BOOTSTRAP_ADMIN_PASSWORD`:

```sh
node dist/scripts/bootstrap-admin.js
```

Remova as quatro variáveis após o bootstrap. Então valide `/health`, `/ready`, login, cadastro de produto com imagem e persistência do upload após um redeploy.

## Verificação

```powershell
docker compose --env-file .env.production -f docker-compose.prod.yml ps
./scripts/smoke-prod.ps1 -Port 8080
docker compose --env-file .env.production -f docker-compose.prod.yml logs --tail 100 backend
```

`GET /health` comprova que o processo está vivo e retorna somente status e versão pública. `GET /ready` consulta o PostgreSQL e retorna 503 quando a dependência não está pronta. Depois, faça login e verifique dashboard, produto com imagem e persistência após `docker compose down` seguido de `up -d`. `down` preserva volumes; `down --volumes` apaga dados e não deve ser usado em produção.

## Backup e restore

O backup do banco usa `pg_dump` custom format e timestamp; o de uploads copia os arquivos para o host. Transfira ambos para mídia/local externo ao servidor e aplique retenção apropriada.

```powershell
./scripts/backup-db.ps1 -EnvFile .env.production
./scripts/backup-uploads.ps1 -EnvFile .env.production
```

Teste periodicamente o restore em banco temporário. O script exige intenção explícita, recusa o nome do banco de produção, recria somente o banco temporário e valida a tabela de migrations:

```powershell
./scripts/restore-db.ps1 -EnvFile .env.production -BackupFile backups/tecpel-AAAA-MM-DD-HHMMSS.dump -TargetDatabase tecpel_restore_test -ConfirmRestore
```

Para validar uploads, copie o diretório de backup para uma instalação temporária e confira assinatura e abertura de uma amostra de imagens. Restaurar o volume real é uma operação manual: pare o backend, preserve uma cópia do volume atual, copie o backup validado e só então reinicie.

## Atualização

1. Faça e valide backups de banco e uploads.
2. Baixe a tag/commit aprovado.
3. Construa as imagens.
4. Execute `migrate` uma única vez.
5. Recrie backend e frontend com `up -d`.
6. Confira `/health`, `/ready`, smoke test, login, dashboard, uploads e logs.

Migrations não são assumidas como reversíveis. Para rollback do código, volte à imagem/tag anterior. Rollback do banco é um problema separado: avalie compatibilidade e, quando necessário, restaure um backup validado em janela controlada. Nunca execute migration reversa ou restore destrutivo automaticamente.

## Segurança e limitações

Em produção, o cookie é HttpOnly, Secure e SameSite=Strict; em desenvolvimento permanece HttpOnly, sem Secure e SameSite=Lax. CORS aceita apenas `CORS_ORIGIN`. O JWT é assinado e validado exclusivamente com HS256. O JSON tem limite configurável, uploads preservam seu limite e validação existentes, e Helmet protege as respostas da API. O Nginx adiciona CSP, proteção contra framing, `nosniff`, política de referência e restrição de recursos do navegador também à SPA. Logs JSON contêm método, caminho, status, duração e request id, mas nunca corpo, cookie, Authorization ou JWT. Erros inesperados recebem resposta genérica sem stack.

O rate limit de login é local à memória do processo, expõe headers de limite/reset e remove janelas expiradas. Ele é adequado à implantação atual de uma instância; uma futura escala horizontal exigirá armazenamento compartilhado. Backups, TLS, HSTS, proteção de borda contra tráfego volumétrico, monitoramento externo, rotação de logs e alertas dependem da operação do ambiente e continuam sob responsabilidade do mantenedor.
