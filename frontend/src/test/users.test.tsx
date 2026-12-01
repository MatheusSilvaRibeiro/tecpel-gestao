import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';

const admin = {
  id: 'a',
  name: 'Admin',
  username: 'admin',
  email: 'admin@tecpel.local',
  role: 'ADMIN',
  active: true,
};
const seller = {
  id: 's',
  name: 'Vendedora',
  username: 'vendedora',
  email: 'v@tecpel.local',
  role: 'VENDEDOR',
  active: true,
};
const fetchMock = vi.fn<typeof fetch>();
const ok = (data: unknown) =>
  Promise.resolve(
    new Response(JSON.stringify({ data, message: null, meta: null }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
function renderUsers() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/users']}>
        <AppRoutes />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
describe('users frontend', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockImplementation((input) =>
      String(input).endsWith('/auth/me')
        ? ok({ user: admin })
        : String(input).endsWith('/users')
          ? ok({ users: [admin, seller], user: seller })
          : ok({ user: seller }),
    );
  });
  it('lists users and creates a seller', async () => {
    const user = userEvent.setup();
    renderUsers();
    expect(await screen.findByText('Vendedora')).toBeVisible();
    await user.type(screen.getByPlaceholderText('Nome'), 'Nova Vendedora');
    await user.type(screen.getByPlaceholderText('Usuário'), 'nova');
    await user.type(screen.getByPlaceholderText('E-mail'), 'nova@example.com');
    await user.type(
      screen.getByPlaceholderText(/Senha inicial/),
      'SenhaSegura@123',
    );
    await user.click(screen.getByRole('button', { name: 'Criar usuário' }));
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringMatching(/\/users$/),
        expect.objectContaining({ method: 'POST' }),
      ),
    );
  });
  it('allows role and status management', async () => {
    const user = userEvent.setup();
    renderUsers();
    await screen.findByText('Vendedora');
    await user.selectOptions(
      screen.getByLabelText('Papel de Vendedora'),
      'ADMIN',
    );
    await user.click(
      screen.getByRole('button', { name: 'Desativar Vendedora' }),
    );
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/users/s'),
        expect.objectContaining({ method: 'PATCH' }),
      ),
    );
  });

  it('resets a password through the secure dialog', async () => {
    const user = userEvent.setup();
    renderUsers();
    await screen.findByText('Vendedora');
    await user.click(
      screen.getByRole('button', { name: 'Redefinir senha de Vendedora' }),
    );
    const dialog = screen.getByRole('dialog', {
      name: 'Redefinir senha de Vendedora',
    });
    expect(
      (within(dialog).getByLabelText('Nova senha') as HTMLInputElement).value,
    ).toHaveLength(16);
    await user.click(
      within(dialog).getByRole('button', { name: 'Redefinir senha' }),
    );
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/users/s/reset-password'),
        expect.objectContaining({ method: 'POST' }),
      ),
    );
    expect(
      await within(dialog).findByText('Senha alterada com sucesso.'),
    ).toBeVisible();
  });
});
