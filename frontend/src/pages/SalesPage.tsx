import { Plus, ReceiptText } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ProductShell, buttonClass } from '../components/products/ProductShell';
import { useSales } from '../hooks/useSales';

const paymentLabels = {
  CASH: 'Dinheiro',
  PIX: 'Pix',
  DEBIT_CARD: 'Cartão de débito',
  CREDIT_CARD: 'Cartão de crédito',
  OTHER: 'Outro',
};
export function SalesPage() {
  const sales = useSales();
  return (
    <ProductShell>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-amber-700">Operação</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            Vendas
          </h1>
          <p className="mt-2 text-stone-500">
            Acompanhe o movimento e inicie um novo atendimento.
          </p>
        </div>
        <Link className={buttonClass} to="/sales/new">
          <Plus className="mr-2 inline" size={18} />
          Nova venda
        </Link>
      </div>
      {sales.isLoading && (
        <p className="py-16 text-center text-stone-400">Carregando vendas...</p>
      )}
      {sales.isError && (
        <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-red-700">
          Não foi possível carregar as vendas.
        </p>
      )}
      {sales.data?.length === 0 && (
        <div className="mt-6 grid min-h-64 place-items-center rounded-2xl border border-dashed border-stone-300 bg-white/60 text-center">
          <div>
            <ReceiptText className="mx-auto text-stone-300" size={40} />
            <p className="mt-3 font-semibold">Nenhuma venda registrada</p>
            <p className="mt-1 text-sm text-stone-500">
              A primeira venda aparecerá aqui.
            </p>
          </div>
        </div>
      )}
      <div className="mt-6 overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="bg-stone-50 text-stone-500">
            <tr>
              <th className="p-4">Data</th>
              <th>Vendedor</th>
              <th>Pagamento</th>
              <th>Total</th>
              <th>Lucro</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {sales.data?.map((sale) => (
              <tr className="border-t border-stone-100" key={sale.id}>
                <td className="p-4">
                  {new Date(sale.createdAt).toLocaleString('pt-BR')}
                </td>
                <td>{sale.soldBy.name}</td>
                <td>{paymentLabels[sale.paymentMethod]}</td>
                <td>R$ {sale.totalAmount.replace('.', ',')}</td>
                <td className="font-medium text-emerald-700">
                  R$ {sale.totalProfit.replace('.', ',')}
                </td>
                <td>
                  <Link
                    className="font-semibold text-amber-700 hover:text-amber-900"
                    to={`/sales/${sale.id}`}
                  >
                    Ver detalhes
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ProductShell>
  );
}
