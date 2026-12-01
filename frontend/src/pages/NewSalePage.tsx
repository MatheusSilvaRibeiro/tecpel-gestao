import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import {
  ArrowLeft,
  PackageOpen,
  Plus,
  ReceiptText,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';

import {
  ProductShell,
  buttonClass,
  fieldClass,
} from '../components/products/ProductShell';
import { useAuth } from '../hooks/useAuth';
import { useProducts } from '../hooks/useProducts';
import { checkoutSchema, type CheckoutValues } from '../schemas/sale';
import { ApiError } from '../services/api-client';
import { createSale } from '../services/sales-api';

interface CartItem {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: string;
  available: number;
}

const brl = (value: number) =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);

export function NewSalePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const products = useProducts({ active: 'true' });
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [stockError, setStockError] = useState('');
  const form = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { paymentMethod: 'PIX' },
  });
  const mutation = useMutation({
    mutationFn: createSale,
    onSuccess: (sale) =>
      navigate(`/sales/${sale.id}`, {
        replace: true,
        state: { created: true },
      }),
  });
  const selected = products.data?.find((product) => product.id === productId);
  const total = cart.reduce(
    (sum, item) => sum + Number(item.unitPrice) * item.quantity,
    0,
  );

  function addItem() {
    if (!selected) return;
    if (quantity > selected.currentStock) {
      setStockError(
        `Estoque insuficiente. Disponível: ${selected.currentStock} unidades.`,
      );
      return;
    }
    setStockError('');
    setCart((current) => [
      ...current,
      {
        productId: selected.id,
        name: selected.name,
        quantity,
        unitPrice: selected.salePrice,
        available: selected.currentStock,
      },
    ]);
    setProductId('');
    setQuantity(1);
  }

  function changePrice(index: number, value: string) {
    setCart((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, unitPrice: value } : item,
      ),
    );
  }

  const submit = form.handleSubmit((values) =>
    mutation.mutate({
      paymentMethod: values.paymentMethod,
      items: cart.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        ...(user?.role === 'ADMIN' ? { unitPrice: item.unitPrice } : {}),
      })),
    }),
  );

  const invalidPrice = cart.some(
    (item) =>
      !/^\d{1,8}(\.\d{1,2})?$/.test(item.unitPrice) ||
      Number(item.unitPrice) <= 0,
  );

  return (
    <ProductShell>
      <header className="mb-7 flex items-start gap-4">
        <Link
          to="/sales"
          className="mt-1 grid size-10 shrink-0 place-items-center rounded-xl border border-stone-200 bg-white text-stone-600 shadow-sm hover:text-stone-950"
          aria-label="Voltar"
        >
          <ArrowLeft size={19} />
        </Link>
        <div>
          <p className="text-sm font-semibold text-amber-700">
            Frente de caixa
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            Nova venda
          </h1>
          <p className="mt-2 text-stone-500">
            Monte o pedido, confira o total e finalize em poucos passos.
          </p>
        </div>
      </header>

      <form
        className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]"
        onSubmit={submit}
      >
        <div className="space-y-6">
          <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-amber-100 text-amber-800">
                <PackageOpen size={20} />
              </span>
              <div>
                <h2 className="font-bold">Adicionar produto</h2>
                <p className="text-sm text-stone-500">
                  Preço e estoque aparecem antes da inclusão.
                </p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_112px_auto] sm:items-end">
              <label>
                <span className="mb-1.5 block text-sm font-semibold">
                  Produto
                </span>
                <select
                  aria-label="Produto"
                  className={fieldClass}
                  value={productId}
                  onChange={(event) => {
                    setProductId(event.target.value);
                    setStockError('');
                  }}
                >
                  <option value="">Selecione um produto</option>
                  {products.data
                    ?.filter(
                      (product) =>
                        !cart.some((item) => item.productId === product.id),
                    )
                    .map((product) => (
                      <option value={product.id} key={product.id}>
                        {product.name} — {brl(Number(product.salePrice))} —{' '}
                        {product.currentStock} un.
                      </option>
                    ))}
                </select>
              </label>
              <label>
                <span className="mb-1.5 block text-sm font-semibold">
                  Quantidade
                </span>
                <input
                  aria-label="Quantidade"
                  className={fieldClass}
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(event) => setQuantity(Number(event.target.value))}
                />
              </label>
              <button
                className={buttonClass}
                type="button"
                onClick={addItem}
                disabled={!selected || quantity < 1}
              >
                <Plus className="mr-2" size={17} />
                Adicionar
              </button>
            </div>
            {selected && (
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 rounded-xl bg-stone-50 px-4 py-3 text-sm">
                <span>
                  <span className="text-stone-500">Preço:</span>{' '}
                  <strong>{brl(Number(selected.salePrice))}</strong>
                </span>
                <span>
                  <span className="text-stone-500">Disponível:</span>{' '}
                  <strong>{selected.currentStock} unidades</strong>
                </span>
              </div>
            )}
            {stockError && (
              <p
                role="alert"
                className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700"
              >
                {stockError}
              </p>
            )}
          </section>

          <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
              <div>
                <h2 className="font-bold">Itens da venda</h2>
                <p className="text-sm text-stone-500">
                  {cart.length} {cart.length === 1 ? 'produto' : 'produtos'} no
                  carrinho
                </p>
              </div>
              <ShoppingBag className="text-stone-300" size={24} />
            </div>
            {cart.length === 0 ? (
              <div className="grid min-h-52 place-items-center px-5 text-center">
                <div>
                  <ShoppingBag className="mx-auto text-stone-300" size={36} />
                  <p className="mt-3 font-semibold">Carrinho vazio</p>
                  <p className="mt-1 text-sm text-stone-500">
                    Selecione o primeiro produto acima.
                  </p>
                </div>
              </div>
            ) : (
              <ul className="divide-y divide-stone-100">
                {cart.map((item, index) => (
                  <li
                    className="grid gap-3 p-4 sm:grid-cols-[1fr_auto_auto] sm:items-center sm:p-5"
                    key={item.productId}
                  >
                    <div>
                      <p className="font-semibold">{item.name}</p>
                      <p className="mt-1 text-xs text-stone-500">
                        {item.available} unidades disponíveis
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <span className="rounded-lg bg-stone-100 px-2.5 py-1.5 font-semibold">
                        {item.quantity} un.
                      </span>
                      {user?.role === 'ADMIN' ? (
                        <label>
                          <span className="sr-only">Preço de {item.name}</span>
                          <input
                            aria-label={`Preço de ${item.name}`}
                            className={`${fieldClass} w-32`}
                            value={item.unitPrice}
                            onChange={(event) =>
                              changePrice(index, event.target.value)
                            }
                          />
                        </label>
                      ) : (
                        <span>{brl(Number(item.unitPrice))}</span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <strong>
                        {brl(Number(item.unitPrice || 0) * item.quantity)}
                      </strong>
                      <button
                        className="grid size-9 place-items-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-600"
                        aria-label={`Remover ${item.name}`}
                        type="button"
                        onClick={() =>
                          setCart((current) =>
                            current.filter(
                              (_, itemIndex) => itemIndex !== index,
                            ),
                          )
                        }
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm xl:sticky xl:top-8">
          <div className="flex items-center gap-3 border-b border-stone-100 pb-5">
            <span className="grid size-10 place-items-center rounded-xl bg-stone-950 text-white">
              <ReceiptText size={19} />
            </span>
            <div>
              <h2 className="font-bold">Resumo da venda</h2>
              <p className="text-sm text-stone-500">
                Confira antes de finalizar
              </p>
            </div>
          </div>
          <dl className="space-y-3 border-b border-stone-100 py-5 text-sm">
            <div className="flex justify-between">
              <dt className="text-stone-500">Itens</dt>
              <dd>{cart.reduce((sum, item) => sum + item.quantity, 0)}</dd>
            </div>
            <div className="flex items-end justify-between gap-4">
              <dt className="text-stone-500">Total</dt>
              <dd className="text-2xl font-black tracking-tight">
                {brl(total)}
              </dd>
            </div>
          </dl>
          <label className="mt-5 block">
            <span className="mb-1.5 block text-sm font-semibold">
              Forma de pagamento
            </span>
            <select
              aria-label="Forma de pagamento"
              className={fieldClass}
              {...form.register('paymentMethod')}
            >
              <option value="CASH">Dinheiro</option>
              <option value="PIX">Pix</option>
              <option value="DEBIT_CARD">Cartão de débito</option>
              <option value="CREDIT_CARD">Cartão de crédito</option>
              <option value="OTHER">Outro</option>
            </select>
          </label>
          {mutation.isError && (
            <p
              role="alert"
              className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700"
            >
              {mutation.error instanceof ApiError
                ? mutation.error.message
                : 'Não foi possível registrar a venda.'}
            </p>
          )}
          <button
            className={`${buttonClass} mt-5 w-full`}
            disabled={cart.length === 0 || mutation.isPending || invalidPrice}
          >
            {mutation.isPending ? 'Finalizando...' : 'Finalizar venda'}
          </button>
          <p className="mt-3 text-center text-xs text-stone-400">
            O estoque será baixado automaticamente.
          </p>
        </aside>
      </form>
    </ProductShell>
  );
}
