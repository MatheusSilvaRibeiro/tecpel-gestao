import { describe, expect, it, vi } from 'vitest';
import { hashPassword, verifyPassword } from '../src/modules/auth/password.js';
import {
  UserManagementService,
  type ManagedUser,
  type UserManagementStore,
} from '../src/modules/users/user-management.js';

function store(users: ManagedUser[]): UserManagementStore {
  return {
    list: async () => users,
    findById: async (id) => users.find((u) => u.id === id) ?? null,
    findByUsername: async (v) => users.find((u) => u.username === v) ?? null,
    findByEmail: async (v) => users.find((u) => u.email === v) ?? null,
    countActiveAdmins: async () =>
      users.filter((u) => u.role === 'ADMIN' && u.active).length,
    create: vi.fn(async (data) => ({ ...data, id: 'new' })),
    update: vi.fn(async (id, data) =>
      Object.assign(
        users.find((u) => u.id === id)!,
        data,
      ),
    ),
  };
}
describe('user management', () => {
  it('creates users with a hash and never exposes it', async () => {
    const repository = store([]);
    const user = await new UserManagementService(repository).create({
      name: 'Vendedora',
      username: 'vendedora',
      email: 'v@example.com',
      role: 'VENDEDOR',
      password: 'strong-password',
    });
    expect(user).not.toHaveProperty('passwordHash');
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({ passwordHash: expect.stringMatching(/^\$2/) }),
    );
  });
  it('protects the current and last active admin', async () => {
    const admin: ManagedUser = {
      id: 'a',
      name: 'Admin',
      username: 'admin',
      email: 'a@example.com',
      role: 'ADMIN',
      active: true,
      passwordHash: 'hash',
    };
    const service = new UserManagementService(store([admin]));
    await expect(
      service.update('a', 'a', { active: false }),
    ).rejects.toMatchObject({ code: 'SELF_LOCKOUT' });
    await expect(
      service.update('other', 'a', { role: 'VENDEDOR' }),
    ).rejects.toMatchObject({ code: 'LAST_ADMIN' });
  });
  it('changes password only when current password matches', async () => {
    const admin: ManagedUser = {
      id: 'a',
      name: 'Admin',
      username: 'admin',
      email: 'a@example.com',
      role: 'ADMIN',
      active: true,
      passwordHash: await hashPassword('old-password'),
    };
    const repository = store([admin]);
    const service = new UserManagementService(repository);
    await expect(
      service.changePassword('a', 'wrong', 'new-strong-password'),
    ).rejects.toMatchObject({ code: 'INVALID_CURRENT_PASSWORD' });
    await service.changePassword('a', 'old-password', 'new-strong-password');
    expect(
      await verifyPassword('new-strong-password', admin.passwordHash),
    ).toBe(true);
  });
});
