import { ImageOff, PackageSearch, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import {
  ProductShell,
  buttonClass,
  fieldClass,
} from '../components/products/ProductShell';
import { useAuth } from '../hooks/useAuth';
import { useProducts } from '../hooks/useProducts';
import { productImageSrc, type ProductType } from '../services/products-api';

const brl = (value: string) =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number(value));

export function ProductsPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [type, setType] = useState<ProductType | ''>('');
  const [active, setActive] = useState('true');
  const products = useProducts({
    search: search || undefined,
    type: type || undefined,
    active,
  });

  return (
    <ProductShell>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-amber-700">Catálogo</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            Produtos
          </h1>
          <p className="mt-2 text-stone-500">
            Encontre preços, disponibilidade e informações de venda em um só
            lugar.
          </p>
        </div>
        {user?.role === 'ADMIN' && (
          <Link className={buttonClass} to="/products/new">
            <Plus className="mr-2" size={18} />
            Novo produto
          </Link>
        )}
      </header>

      <section
        className="mt-7 grid gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:grid-cols-[minmax(240px,1fr)_180px_160px]"
        aria-label="Filtros"
      >
        <label>
          <span className="mb-1.5 block text-sm font-semibold text-stone-700">
            Buscar produto
          </span>
          <span className="relative block">
            <Search
              className="absolute left-3.5 top-3.5 text-stone-400"
              size={17}
            />
            <input
              className={`${fieldClass} pl-10`}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Nome ou marca"
            />
          </span>
        </label>
        <label>
          <span className="mb-1.5 block text-sm font-semibold text-stone-700">
            Categoria
          </span>
          <select
            className={fieldClass}
            value={type}
            onChange={(event) =>
              setType(event.target.value as ProductType | '')
            }
          >
            <option value="">Todas</option>
            <option value="PERFUME">Perfumes</option>
            <option value="CREAM">Cremes</option>
          </select>
        </label>
        <label>
          <span className="mb-1.5 block text-sm font-semibold text-stone-700">
            Status
          </span>
          <select
            className={fieldClass}
            value={active}
            onChange={(event) => setActive(event.target.value)}
          >
            <option value="true">Ativos</option>
            <option value="false">Inativos</option>
            <option value="">Todos</option>
          </select>
        </label>
      </section>

      {products.isLoading && (
        <div
          role="status"
          className="grid min-h-72 place-items-center text-stone-500"
        >
          Carregando produtos...
        </div>
      )}
      {products.isError && (
        <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-red-700">
          Não foi possível carregar os produtos.
        </p>
      )}
      {products.data?.length === 0 && (
        <div className="mt-6 grid min-h-72 place-items-center rounded-2xl border border-dashed border-stone-300 bg-white/60 text-center">
          <div>
            <PackageSearch className="mx-auto text-stone-300" size={42} />
            <p className="mt-3 font-semibold">Nenhum produto encontrado</p>
            <p className="mt-1 text-sm text-stone-500">
              Ajuste os filtros ou cadastre um novo item.
            </p>
          </div>
        </div>
      )}

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {products.data?.map((product) => {
          const stockTone =
            product.currentStock === 0
              ? 'bg-red-50 text-red-700'
              : product.currentStock <= 5
                ? 'bg-amber-50 text-amber-800'
                : 'bg-emerald-50 text-emerald-700';
          return (
            <li key={product.id}>
              <Link
                to={`/products/${product.id}`}
                className="group grid h-full grid-cols-[112px_1fr] overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md sm:grid-cols-1"
              >
                <div className="grid min-h-32 place-items-center overflow-hidden bg-stone-100 sm:h-44">
                  {product.imageUrl ? (
                    <img
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                      src={productImageSrc(product.imageUrl)!}
                      alt={`Foto de ${product.name}`}
                    />
                  ) : (
                    <div className="text-center text-stone-400">
                      <ImageOff className="mx-auto" size={28} />
                      <span className="mt-2 hidden text-xs sm:block">
                        Sem foto
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex min-w-0 flex-col p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold uppercase tracking-wide text-stone-400">
                        {product.brand || 'Sem marca'}
                      </p>
                      <h2 className="mt-1 line-clamp-2 font-bold leading-snug">
                        {product.name}
                      </h2>
                    </div>
                    {!product.active && (
                      <span className="rounded-full bg-stone-100 px-2 py-1 text-xs text-stone-500">
                        Inativo
                      </span>
                    )}
                  </div>
                  <div className="mt-auto flex items-end justify-between gap-3 pt-5">
                    <strong className="text-lg">
                      {brl(product.salePrice)}
                    </strong>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${stockTone}`}
                    >
                      {product.currentStock} un.
                    </span>
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </ProductShell>
  );
}
