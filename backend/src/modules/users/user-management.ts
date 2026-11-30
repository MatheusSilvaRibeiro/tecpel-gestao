import { AppError } from '../../errors/app-error.js';
import { hashPassword, verifyPassword } from '../auth/password.js';
import type { UserRole } from '../auth/user-store.js';

export interface ManagedUser {
  id: string;
  name: string;
  username: string;
  email: string;
  role: UserRole;
  active: boolean;
  passwordHash: string;
}
export interface UserManagementStore {
  list(): Promise<ManagedUser[]>;
  findById(id: string): Promise<ManagedUser | null>;
  findByUsername(username: string): Promise<ManagedUser | null>;
  findByEmail(email: string): Promise<ManagedUser | null>;
  countActiveAdmins(): Promise<number>;
  create(data: Omit<ManagedUser, 'id'>): Promise<ManagedUser>;
  update(
    id: string,
    data: Partial<Omit<ManagedUser, 'id'>>,
  ): Promise<ManagedUser>;
}
export const publicManagedUser = (user: ManagedUser) => ({
  id: user.id,
  name: user.name,
  username: user.username,
  email: user.email,
  role: user.role,
  active: user.active,
});
export class UserManagementService {
  constructor(private readonly store: UserManagementStore) {}
  async list() {
    return (await this.store.list()).map(publicManagedUser);
  }
  async create(input: {
    name: string;
    username: string;
    email: string;
    role: UserRole;
    password: string;
  }) {
    await this.ensureUnique(input.username, input.email);
    return publicManagedUser(
      await this.store.create({
        name: input.name,
        username: input.username,
        email: input.email,
        role: input.role,
        passwordHash: await hashPassword(input.password),
        active: true,
      }),
    );
  }
  async update(
    actorId: string,
    id: string,
    input: Partial<
      Pick<ManagedUser, 'name' | 'username' | 'email' | 'role' | 'active'>
    >,
  ) {
    const current = await this.get(id);
    if (
      actorId === id &&
      (input.active === false || (input.role && input.role !== 'ADMIN'))
    )
      throw new AppError(
        409,
        'SELF_LOCKOUT',
        'Você não pode remover seu próprio acesso administrativo.',
      );
    if (
      current.role === 'ADMIN' &&
      current.active &&
      (input.active === false || input.role === 'VENDEDOR') &&
      (await this.store.countActiveAdmins()) <= 1
    )
      throw new AppError(
        409,
        'LAST_ADMIN',
        'A instalação precisa manter ao menos um ADMIN ativo.',
      );
    if (input.username || input.email)
      await this.ensureUnique(
        input.username ?? current.username,
        input.email ?? current.email,
        id,
      );
    return publicManagedUser(await this.store.update(id, input));
  }
  async resetPassword(id: string, password: string) {
    await this.get(id);
    await this.store.update(id, { passwordHash: await hashPassword(password) });
  }
  async changePassword(
    id: string,
    currentPassword: string,
    newPassword: string,
  ) {
    const user = await this.get(id);
    if (!(await verifyPassword(currentPassword, user.passwordHash)))
      throw new AppError(
        400,
        'INVALID_CURRENT_PASSWORD',
        'Senha atual inválida.',
      );
    await this.store.update(id, {
      passwordHash: await hashPassword(newPassword),
    });
  }
  private async get(id: string) {
    const user = await this.store.findById(id);
    if (!user)
      throw new AppError(404, 'USER_NOT_FOUND', 'Usuário não encontrado.');
    return user;
  }
  private async ensureUnique(
    username: string,
    email: string,
    exceptId?: string,
  ) {
    const [byUsername, byEmail] = await Promise.all([
      this.store.findByUsername(username),
      this.store.findByEmail(email),
    ]);
    if (
      (byUsername && byUsername.id !== exceptId) ||
      (byEmail && byEmail.id !== exceptId)
    )
      throw new AppError(
        409,
        'USER_ALREADY_EXISTS',
        'Usuário ou e-mail já cadastrado.',
      );
  }
}
