import {
  BarChart3,
  ClipboardClock,
  FileBarChart,
  LayoutDashboard,
  LogOut,
  Package,
  ShoppingCart,
  Sparkles,
  Truck,
  Users,
} from 'lucide-react';
import type { PropsWithChildren } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';

import { useAuth } from '../../hooks/useAuth';

const navigation = [
  { to: '/dashboard', label: 'Visão geral', icon: LayoutDashboard },
  { to: '/sales', label: 'Vendas', icon: ShoppingCart },
  { to: '/products', label: 'Produtos', icon: Package },
  { to: '/purchases', label: 'Compras', icon: Truck, admin: true },
  { to: '/analytics', label: 'Análises', icon: BarChart3 },
  { to: '/reports', label: 'Relatórios', icon: FileBarChart },
  { to: '/audit', label: 'Histórico', icon: ClipboardClock, admin: true },
  { to: '/users', label: 'Equipe', icon: Users, admin: true },
];

export function ProductShell({ children }: PropsWithChildren) {
  const { logout, isLoggingOut, user } = useAuth();
  const navigate = useNavigate();

  return (
    <main className="min-h-screen bg-[#f5f2ed] text-stone-900 lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="border-b border-stone-200 bg-stone-950 text-stone-100 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-5 py-4 lg:px-6 lg:py-7">
          <NavLink to="/dashboard" className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-amber-300 font-black text-stone-950">
              TP
            </span>
            <span>
              <strong className="block leading-tight">TecPel</strong>
              <span className="text-xs text-stone-400">Gestão inteligente</span>
            </span>
          </NavLink>
          <Sparkles className="text-amber-300 lg:hidden" size={20} />
        </div>

        <nav
          className="flex gap-1 overflow-x-auto px-4 pb-4 lg:flex-1 lg:flex-col lg:overflow-visible lg:pb-0"
          aria-label="Principal"
        >
          {navigation
            .filter((item) => !item.admin || user?.role === 'ADMIN')
            .map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-amber-300 text-stone-950'
                      : 'text-stone-400 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                <Icon size={18} />
                {label}
              </NavLink>
            ))}
        </nav>

        <div className="hidden border-t border-white/10 p-4 lg:block">
          <div className="mb-3 px-2">
            <p className="truncate text-sm font-semibold">{user?.name}</p>
            <p className="text-xs text-stone-500">
              {user?.role === 'ADMIN' ? 'Administrador' : 'Vendedor'}
            </p>
          </div>
          <button
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 p-2 text-xs text-stone-300 hover:bg-white/5 disabled:opacity-50"
            type="button"
            disabled={isLoggingOut}
            onClick={async () => {
              await logout();
              navigate('/login', { replace: true });
            }}
          >
            <LogOut size={15} />
            Sair
          </button>
        </div>
      </aside>

      <div className="min-w-0 px-4 py-6 sm:px-7 lg:px-10 lg:py-9">
        <div className="mx-auto max-w-7xl">{children}</div>
      </div>
    </main>
  );
}

export const fieldClass =
  'w-full rounded-xl border border-stone-200 bg-white px-3.5 py-3 text-stone-900 shadow-sm outline-none transition placeholder:text-stone-400 focus:border-amber-500 focus:ring-4 focus:ring-amber-100 disabled:bg-stone-100';
export const buttonClass =
  'inline-flex items-center justify-center rounded-xl bg-stone-950 px-4 py-3 font-semibold text-white shadow-sm transition hover:bg-stone-800 focus:outline-none focus:ring-4 focus:ring-stone-200 disabled:cursor-not-allowed disabled:opacity-50';
