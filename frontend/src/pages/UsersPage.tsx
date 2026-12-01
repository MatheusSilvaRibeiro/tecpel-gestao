import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, RefreshCw, UserPlus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { PasswordDialog } from '../components/PasswordDialog';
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
  const [password, setPassword] = useState(generatePassword);
  const [resetTarget, setResetTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [resetPasswordValue, setResetPasswordValue] =
    useState(generatePassword);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    await create.mutateAsync({
      name: String(data.get('name')),
      username: String(data.get('username')),
      email: String(data.get('email')),
      role: data.get('role') as 'ADMIN' | 'VENDEDOR',
      password,
    });
    form.reset();
    setMessage(`Usuário criado. Entregue a senha inicial: ${password}`);
    setPassword(generatePassword());
  };
  return (
    <ProductShell>
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-amber-700">
              Equipe e acesso
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">Usuários</h1>
            <p className="mt-2 text-stone-500">
              Crie acessos e defina o que cada pessoa pode visualizar.
            </p>
          </div>
        </div>
        <form
          onSubmit={submit}
          className="grid gap-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm md:grid-cols-2 xl:grid-cols-3"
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
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <div className="flex gap-2">
            <button
              className="rounded-xl border border-stone-200 px-3 text-stone-600 hover:bg-stone-50"
              type="button"
              title="Gerar outra senha"
              aria-label="Gerar outra senha"
              onClick={() => setPassword(generatePassword())}
            >
              <RefreshCw size={17} />
            </button>
            <button
              className="rounded-xl border border-stone-200 px-3 text-stone-600 hover:bg-stone-50"
              type="button"
              title="Copiar senha inicial"
              aria-label="Copiar senha inicial"
              onClick={() => void navigator.clipboard?.writeText(password)}
            >
              <Copy size={17} />
            </button>
            <button
              className={`${buttonClass} flex-1`}
              disabled={create.isPending}
            >
              <UserPlus className="mr-2" size={18} />
              {create.isPending ? 'Criando...' : 'Criar usuário'}
            </button>
          </div>
          <p className="text-xs text-stone-500 md:col-span-2 xl:col-span-3">
            Uma senha forte já vem preenchida. Copie e entregue ao novo usuário
            por um canal seguro.
          </p>
        </form>
        {message && (
          <p
            role="status"
            className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800"
          >
            {message}
          </p>
        )}
        {users.isLoading ? (
          <p>Carregando usuários...</p>
        ) : users.isError ? (
          <p role="alert">Não foi possível carregar os usuários.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white p-2 shadow-sm">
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
                  <tr key={user.id} className="border-t border-stone-100">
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
                        aria-label={`Redefinir senha de ${user.name}`}
                        onClick={() => {
                          setResetPasswordValue(generatePassword());
                          setResetTarget({ id: user.id, name: user.name });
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
      <PasswordDialog
        open={Boolean(resetTarget)}
        title={`Redefinir senha de ${resetTarget?.name ?? ''}`}
        description="Gere uma senha temporária, copie e entregue por um canal seguro."
        submitLabel="Redefinir senha"
        generatedPassword={resetPasswordValue}
        onGenerate={() => setResetPasswordValue(generatePassword())}
        onClose={() => setResetTarget(null)}
        onSubmit={async ({ newPassword }) => {
          if (!resetTarget) return;
          await reset.mutateAsync({
            id: resetTarget.id,
            password: newPassword,
          });
        }}
      />
    </ProductShell>
  );
}

function generatePassword() {
  const alphabet =
    'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
  const values = new Uint32Array(16);
  crypto.getRandomValues(values);
  return Array.from(values, (value) => alphabet[value % alphabet.length]).join(
    '',
  );
}
