import type { PrismaClient } from '@prisma/client';
import type { UserManagementStore } from './user-management.js';
export class PrismaUserManagementStore implements UserManagementStore {
  constructor(private readonly prisma: PrismaClient) {}
  list() {
    return this.prisma.user.findMany({ orderBy: { name: 'asc' } });
  }
  findById(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }
  findByUsername(username: string) {
    return this.prisma.user.findUnique({ where: { username } });
  }
  findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }
  countActiveAdmins() {
    return this.prisma.user.count({ where: { role: 'ADMIN', active: true } });
  }
  create(data: Parameters<UserManagementStore['create']>[0]) {
    return this.prisma.user.create({ data });
  }
  update(id: string, data: Parameters<UserManagementStore['update']>[1]) {
    return this.prisma.user.update({ where: { id }, data });
  }
}
