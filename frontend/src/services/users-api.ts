import { apiRequest } from './api-client';
import type { AuthUser, UserRole } from './auth-api';
export type ManagedUser = AuthUser;
export const listUsers = async () =>
  (await apiRequest<{ users: ManagedUser[] }>('/users')).users;
export const createUser = async (input: {
  name: string;
  username: string;
  email: string;
  role: UserRole;
  password: string;
}) =>
  (
    await apiRequest<{ user: ManagedUser }>('/users', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  ).user;
export const updateUser = async (
  id: string,
  input: Partial<
    Pick<ManagedUser, 'name' | 'username' | 'email' | 'role' | 'active'>
  >,
) =>
  (
    await apiRequest<{ user: ManagedUser }>(`/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    })
  ).user;
export const resetPassword = (id: string, password: string) =>
  apiRequest<null>(`/users/${id}/reset-password`, {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
export const changePassword = (currentPassword: string, newPassword: string) =>
  apiRequest<null>('/users/me/password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
