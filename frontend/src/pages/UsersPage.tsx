import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import {
  ProductShell,
  buttonClass,
  fieldClass,
} from '../components/products/ProductShell';
import {
  createUser,
  listUsers,
  resetPassword,
  updateUser,
} from '../services/users-api';

export function UsersPage() {
  const client = useQueryClient();
  const users = useQuery({ queryKey: ['users'], queryFn: listUsers });
  const refresh = () => client.invalidateQueries({ queryKey: ['users'] });
  const create = useMutation({ mutationFn: createUser, onSuccess: refresh });
  const update = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Parameters<typeof updateUser>[1];
    }) => updateUser(id, data),
    onSuccess: refresh,
  });
  const reset = useMutation({
    mutationFn: ({ id, password }: { id: string; password: string }) =>
      resetPassword(id, password),
  });
  const [message, setMessage] = useState('');
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    await create.mutateAsync({
      name: String(data.get('name')),
      username: String(data.get('username')),
      email: String(data.get('email')),
      role: data.get('role') as 'ADMIN' | 'VENDEDOR',
      password: String(data.get('password')),
    });
    form.reset();
    setMessage('Usuário criado com sucesso.');
  };
  return (
    <ProductShell>
      <section className="space-y-6">
        <div>
          <p className="text-sm uppercase tracking-widest text-amber-300">
            Administração
          </p>
          <h1 className="text-3xl font-bold">Usuários</h1>
        </div>
        <form
          onSubmit={submit}
          className="grid gap-3 rounded-2xl border border-white/10 p-4 md:grid-cols-3"
        >
          <input
            className={fieldClass}
            name="name"
            placeholder="Nome"
            required
            minLength={2}
          />
          <input
            className={fieldClass}
            name="username"
            placeholder="Usuário"
            required
            minLength={3}
          />
          <input
            className={fieldClass}
            name="email"
            type="email"
            placeholder="E-mail"
            required
          />
          <select className={fieldClass} name="role">
            <option value="VENDEDOR">Vendedor</option>
            <option value="ADMIN">Administrador</option>
          </select>
          <input
            className={fieldClass}
            name="password"
            type="password"
            placeholder="Senha inicial (12+ caracteres)"
            required
            minLength={12}
          />
          <button className={buttonClass} disabled={create.isPending}>
            Criar usuário
          </button>
        </form>
        {message && (
          <p role="status" className="text-emerald-300">
            {message}
          </p>
        )}
        {users.isLoading ? (
          <p>Carregando usuários...</p>
        ) : users.isError ? (
          <p role="alert">Não foi possível carregar os usuários.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-stone-400">
                  <th className="p-3">Nome</th>
                  <th>Usuário</th>
                  <th>Papel</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {users.data?.map((user) => (
                  <tr key={user.id} className="border-t border-white/10">
                    <td className="p-3">
                      {user.name}
                      <br />
                      <span className="text-xs text-stone-500">
                        {user.email}
                      </span>
                    </td>
                    <td>{user.username}</td>
                    <td>
                      <select
                        aria-label={`Papel de ${user.name}`}
                        className={fieldClass}
                        value={user.role}
                        onChange={(e) =>
                          update.mutate({
                            id: user.id,
                            data: {
                              role: e.target.value as 'ADMIN' | 'VENDEDOR',
                            },
                          })
                        }
                      >
                        <option value="ADMIN">ADMIN</option>
                        <option value="VENDEDOR">VENDEDOR</option>
                      </select>
                    </td>
                    <td>{user.active ? 'Ativo' : 'Inativo'}</td>
                    <td className="space-x-2">
                      <button
                        className="underline"
                        aria-label={`${user.active ? 'Desativar' : 'Ativar'} ${user.name}`}
                        onClick={() =>
                          update.mutate({
                            id: user.id,
                            data: { active: !user.active },
                          })
                        }
                      >
                        {user.active ? 'Desativar' : 'Ativar'}
                      </button>
                      <button
                        className="underline"
                        onClick={() => {
                          const password = window.prompt(
                            'Nova senha (12+ caracteres)',
                          );
                          if (password) reset.mutate({ id: user.id, password });
                        }}
                      >
                        Redefinir senha
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </ProductShell>
  );
}
