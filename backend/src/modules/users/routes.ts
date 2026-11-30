import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { AppError } from '../../errors/app-error.js';
import { authorize } from '../auth/authorize.js';
import {
  UserManagementService,
  type UserManagementStore,
} from './user-management.js';
const password = z.string().min(12).max(128);
const createSchema = z.object({
  name: z.string().trim().min(2),
  username: z.string().trim().min(3),
  email: z.email(),
  role: z.enum(['ADMIN', 'VENDEDOR']),
  password,
});
const updateSchema = createSchema
  .omit({ password: true })
  .extend({ active: z.boolean() })
  .partial()
  .refine((v) => Object.keys(v).length > 0);
const resetSchema = z.object({ password });
const changeSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: password,
});
function parse<T>(schema: z.ZodType<T>, value: unknown) {
  const result = schema.safeParse(value);
  if (!result.success)
    throw new AppError(400, 'VALIDATION_ERROR', 'Dados de usuário inválidos.');
  return result.data;
}
export function createUsersRouter(
  store: UserManagementStore,
  authenticate: RequestHandler,
) {
  const router = Router();
  const service = new UserManagementService(store);
  router.use(authenticate);
  router.post('/me/password', async (req, res, next) => {
    try {
      const input = parse(changeSchema, req.body);
      await service.changePassword(
        req.authUser.id,
        input.currentPassword,
        input.newPassword,
      );
      res.json({
        data: null,
        message: 'Senha alterada com sucesso.',
        meta: null,
      });
    } catch (e) {
      next(e);
    }
  });
  router.use(authorize('ADMIN'));
  router.get('/', async (_req, res, next) => {
    try {
      res.json({
        data: { users: await service.list() },
        message: null,
        meta: null,
      });
    } catch (e) {
      next(e);
    }
  });
  router.post('/', async (req, res, next) => {
    try {
      res.status(201).json({
        data: { user: await service.create(parse(createSchema, req.body)) },
        message: 'Usuário criado com sucesso.',
        meta: null,
      });
    } catch (e) {
      next(e);
    }
  });
  router.patch('/:id', async (req, res, next) => {
    try {
      res.json({
        data: {
          user: await service.update(
            req.authUser.id,
            String(req.params.id),
            parse(updateSchema, req.body),
          ),
        },
        message: 'Usuário atualizado com sucesso.',
        meta: null,
      });
    } catch (e) {
      next(e);
    }
  });
  router.post('/:id/reset-password', async (req, res, next) => {
    try {
      await service.resetPassword(
        String(req.params.id),
        parse(resetSchema, req.body).password,
      );
      res.json({
        data: null,
        message: 'Senha redefinida com sucesso.',
        meta: null,
      });
    } catch (e) {
      next(e);
    }
  });
  return router;
}
