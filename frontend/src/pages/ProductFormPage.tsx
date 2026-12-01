import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, ImagePlus, Save } from 'lucide-react';
import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';

import {
  ProductShell,
  buttonClass,
  fieldClass,
} from '../components/products/ProductShell';
import { useProduct, useProductMutations } from '../hooks/useProducts';
import { productSchema, type ProductFormValues } from '../schemas/product';
import { ApiError } from '../services/api-client';

export function ProductFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const product = useProduct(id ?? '');
  const mutations = useProductMutations(id);
  const navigate = useNavigate();
  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: '',
      brand: '',
      description: '',
      type: 'PERFUME',
      salePrice: '',
    },
  });

  useEffect(() => {
    if (product.data)
      form.reset({
        name: product.data.name,
        brand: product.data.brand ?? '',
        description: product.data.description ?? '',
        type: product.data.type,
        salePrice: product.data.salePrice,
      });
  }, [form, product.data]);

  async function submit(values: ProductFormValues) {
    const input = {
      ...values,
      image: values.image?.[0],
      brand: values.brand,
      description: values.description,
    };
    try {
      const saved = editing
        ? await mutations.update.mutateAsync(input)
        : await mutations.create.mutateAsync(input);
      navigate(`/products/${saved.id}`);
    } catch (error) {
      form.setError('root', {
        message:
          error instanceof ApiError
            ? error.message
            : 'Não foi possível salvar o produto.',
      });
    }
  }

  if (editing && product.isLoading)
    return (
      <ProductShell>
        <p>Carregando produto...</p>
      </ProductShell>
    );

  const returnTo = editing ? `/products/${id}` : '/products';

  return (
    <ProductShell>
      <header className="mb-7 flex items-start gap-4">
        <Link
          to={returnTo}
          className="mt-1 grid size-10 shrink-0 place-items-center rounded-xl border border-stone-200 bg-white text-stone-600 shadow-sm hover:text-stone-950"
          aria-label="Voltar"
        >
          <ArrowLeft size={19} />
        </Link>
        <div>
          <p className="text-sm font-semibold text-amber-700">
            Catálogo de produtos
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            {editing ? 'Editar produto' : 'Cadastrar produto'}
          </h1>
          <p className="mt-2 max-w-2xl text-stone-500">
            Informe apenas o essencial agora. O estoque entra depois, por uma
            compra ou movimentação.
          </p>
        </div>
      </header>

      <form
        className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]"
        onSubmit={form.handleSubmit(submit)}
      >
        <div className="space-y-6">
          <FormSection
            title="Identificação"
            description="Dados usados na busca e durante uma venda."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="Nome do produto"
                required
                error={form.formState.errors.name?.message}
                wide
              >
                <input
                  className={fieldClass}
                  placeholder="Ex.: Kaiak Clássico 100 ml"
                  autoFocus={!editing}
                  {...form.register('name')}
                />
              </Field>
              <Field label="Marca">
                <input
                  className={fieldClass}
                  placeholder="Ex.: Natura"
                  {...form.register('brand')}
                />
              </Field>
              <Field label="Categoria">
                <select className={fieldClass} {...form.register('type')}>
                  <option value="PERFUME">Perfume</option>
                  <option value="CREAM">Creme</option>
                </select>
              </Field>
              <Field label="Descrição" wide>
                <textarea
                  className={`${fieldClass} min-h-28 resize-y`}
                  placeholder="Fragrância, volume e observações importantes."
                  {...form.register('description')}
                />
              </Field>
            </div>
          </FormSection>

          <FormSection
            title="Venda"
            description="Defina o valor sugerido para sua equipe."
          >
            <Field
              label="Preço de venda"
              required
              error={form.formState.errors.salePrice?.message}
            >
              <div className="relative max-w-xs">
                <span className="absolute left-3.5 top-3 text-stone-500">
                  R$
                </span>
                <input
                  className={`${fieldClass} pl-11`}
                  inputMode="decimal"
                  placeholder="149,90"
                  {...form.register('salePrice')}
                />
              </div>
            </Field>
          </FormSection>
        </div>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <div className="mb-4 grid aspect-square place-items-center rounded-xl border-2 border-dashed border-stone-200 bg-stone-50 text-center text-stone-400">
              <div>
                <ImagePlus className="mx-auto mb-2" size={32} />
                <p className="text-sm font-semibold text-stone-600">
                  Foto do produto
                </p>
                <p className="mt-1 text-xs">PNG, JPG ou WebP</p>
              </div>
            </div>
            <label className="block cursor-pointer rounded-xl border border-stone-200 px-4 py-2.5 text-center text-sm font-semibold hover:bg-stone-50">
              Escolher imagem
              <input
                className="sr-only"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                {...form.register('image')}
              />
            </label>
          </section>

          {form.formState.errors.root && (
            <p
              role="alert"
              className="rounded-xl bg-red-50 p-4 text-sm text-red-700"
            >
              {form.formState.errors.root.message}
            </p>
          )}
          <button
            className={`${buttonClass} w-full`}
            disabled={form.formState.isSubmitting}
            type="submit"
          >
            <Save className="mr-2" size={18} />
            {form.formState.isSubmitting ? 'Salvando...' : 'Salvar produto'}
          </button>
          <Link
            to={returnTo}
            className="block rounded-xl px-4 py-3 text-center text-sm font-semibold text-stone-600 hover:bg-stone-200/60"
          >
            Cancelar
          </Link>
        </aside>
      </form>
    </ProductShell>
  );
}

function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mb-6 mt-1 text-sm text-stone-500">{description}</p>
      {children}
    </section>
  );
}

function Field({
  label,
  required,
  error,
  wide,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <label className={wide ? 'sm:col-span-2' : undefined}>
      <span className="mb-1.5 block text-sm font-semibold">
        {label} {required && <span className="text-red-600">*</span>}
      </span>
      {children}
      {error && (
        <span role="alert" className="mt-1.5 block text-sm text-red-600">
          {error}
        </span>
      )}
    </label>
  );
}
