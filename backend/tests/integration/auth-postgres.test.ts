import { PrismaClient, UserRole } from '@prisma/client';
import {
  PostgreSqlContainer,
  type StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { ensureAdminUser } from '../../prisma/seed.js';
import { createApp } from '../../src/app.js';
import { hashPassword } from '../../src/modules/auth/password.js';
import { PrismaUserStore } from '../../src/modules/auth/prisma-user-store.js';
import { createTokenService } from '../../src/modules/auth/token.js';
import { PrismaUserManagementStore } from '../../src/modules/users/prisma-user-management-store.js';
import { applyPrismaMigrations } from './helpers/apply-prisma-migrations.js';
import { resetIntegrationDatabase } from './helpers/reset-integration-database.js';

const cookieName = 'tecpel_auth';
const tokenService = createTokenService({
  secret: 'postgres-integration-secret-with-at-least-32-characters',
  expiresIn: '8h',
});

let container: StartedPostgreSqlContainer;
let prisma: PrismaClient;
let store: PrismaUserStore;
let app: ReturnType<typeof createApp>;

async function createUser(overrides: { active?: boolean } = {}) {
  return prisma.user.create({
    data: {
      name: 'Administrador',
      username: 'admin',
      email: 'admin@tecpel.local',
      passwordHash: await hashPassword('Admin@123'),
      role: UserRole.ADMIN,
      active: overrides.active ?? true,
    },
  });
}

beforeAll(async () => {
  container = await new PostgreSqlContainer('postgres:17-alpine')
    .withDatabase('tecpel_auth_test')
    .withUsername('tecpel_test')
    .withPassword('tecpel_test')
    .start();

  await applyPrismaMigrations(container);

  process.env.DATABASE_URL = container.getConnectionUri();
  prisma = new PrismaClient();
  store = new PrismaUserStore(prisma);
  app = createApp({
    userStore: store,
    tokenService,
    authCookie: { name: cookieName, maxAgeMs: 8 * 60 * 60 * 1000 },
    userManagementStore: new PrismaUserManagementStore(prisma),
  });
});

beforeEach(async () => {
  await resetIntegrationDatabase(prisma);
});

afterAll(async () => {
  await prisma?.$disconnect();
  await container?.stop();
});

describe('autenticação com PostgreSQL e Prisma', () => {
  it('cria usuário e recupera por username e id', async () => {
    const created = await createUser();

    await expect(store.findByUsername(created.username)).resolves.toMatchObject(
      {
        id: created.id,
        username: created.username,
      },
    );
    await expect(store.findById(created.id)).resolves.toMatchObject({
      id: created.id,
      email: created.email,
    });
  });

  it('faz login com usuário persistido sem expor o hash', async () => {
    await createUser();

    const response = await request(app)
      .post('/auth/login')
      .send({ username: 'admin', password: 'Admin@123' });

    expect(response.status).toBe(200);
    expect(response.headers['set-cookie']?.[0]).toContain('HttpOnly');
    expect(response.body.data.user.username).toBe('admin');
    expect(response.body.data.user).not.toHaveProperty('passwordHash');
  });

  it('retorna o usuário persistido em /auth/me', async () => {
    const user = await createUser();
    const token = tokenService.sign(user.id);

    const response = await request(app)
      .get('/auth/me')
      .set('Cookie', `${cookieName}=${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.user).toMatchObject({
      id: user.id,
      username: user.username,
    });
  });

  it('bloqueia usuário inativo persistido', async () => {
    await createUser({ active: false });

    const response = await request(app)
      .post('/auth/login')
      .send({ username: 'admin', password: 'Admin@123' });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('USER_INACTIVE');
  });

  it('mantém seed idempotente sem redefinir senha existente', async () => {
    const admin = {
      name: 'Administrador',
      username: 'admin',
      email: 'admin@tecpel.local',
      password: 'Admin@123',
    };

    const firstExecution = await ensureAdminUser(prisma, admin);
    expect(firstExecution.username).toBe('admin');
    expect(await prisma.user.count({ where: { username: 'admin' } })).toBe(1);

    const secondExecution = await ensureAdminUser(prisma, admin);
    expect(secondExecution.id).toBe(firstExecution.id);
    expect(await prisma.user.count({ where: { username: 'admin' } })).toBe(1);

    const changedPasswordHash = await hashPassword('SenhaAlterada@123');
    await prisma.user.update({
      where: { username: 'admin' },
      data: { passwordHash: changedPasswordHash },
    });

    await ensureAdminUser(prisma, admin);

    const persisted = await prisma.user.findUniqueOrThrow({
      where: { username: 'admin' },
    });
    expect(persisted.passwordHash).toBe(changedPasswordHash);
    expect(await prisma.user.count({ where: { username: 'admin' } })).toBe(1);
  });

  it('administra usuários e troca a própria senha com persistência real', async () => {
    const admin = await createUser();
    const cookie = `${cookieName}=${tokenService.sign(admin.id)}`;
    const created = await request(app)
      .post('/users')
      .set('Cookie', cookie)
      .send({
        name: 'Vendedora',
        username: 'vendedora',
        email: 'vendedora@tecpel.local',
        role: 'VENDEDOR',
        password: 'SenhaSegura@123',
      });
    expect(created.status).toBe(201);
    expect(created.body.data.user).not.toHaveProperty('passwordHash');
    const sellerId = created.body.data.user.id as string;
    const deactivated = await request(app)
      .patch(`/users/${sellerId}`)
      .set('Cookie', cookie)
      .send({ active: false });
    expect(deactivated.status, JSON.stringify(deactivated.body)).toBe(200);
    expect(deactivated.body.data.user.active).toBe(false);
    const changed = await request(app)
      .post('/users/me/password')
      .set('Cookie', cookie)
      .send({
        currentPassword: 'Admin@123',
        newPassword: 'NovaSenhaSegura@123',
      });
    expect(changed.status).toBe(200);
    expect(
      (
        await request(app)
          .post('/auth/login')
          .send({ username: 'admin', password: 'NovaSenhaSegura@123' })
      ).status,
    ).toBe(200);
  });
});
