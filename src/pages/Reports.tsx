import { useMemo } from "react";
import PageHeader from "@/components/PageHeader";
import { useStore } from "@/store/useStore";
import { buildMergedFeed } from "@/lib/merged";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function Reports() {
  const products = useStore((s) => s.products);
  const locations = useStore((s) => s.locations);
  const stock = useStore((s) => s.stock);
  const sales = useStore((s) => s.sales);
  const movements = useStore((s) => s.movements);

  const feed = useMemo(
    () => buildMergedFeed({ products, locations, stock, sales, movements }),
    [products, locations, stock, sales, movements]
  );

  const stockByLocation = useMemo(() => {
    return locations.map((loc) => {
      const items = stock.filter((s) => s.locationId === loc.id);
      const valueAtCost = items.reduce((sum, s) => {
        const p = products.find((p) => p.id === s.productId);
        return sum + (p ? p.cost * s.quantity : 0);
      }, 0);
      const totalQty = items.reduce((sum, s) => sum + s.quantity, 0);
      return { id: loc.id, name: loc.name, totalQty, valueAtCost };
    });
  }, [locations, stock, products]);

  const topProducts = useMemo(
    () => [...feed.products].sort((a, b) => b.revenue - a.revenue).slice(0, 5),
    [feed]
  );

  const salesByDay = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sales) {
      const day = s.date.slice(0, 10);
      map.set(day, (map.get(day) ?? 0) + s.total);
    }
    return [...map.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  }, [sales]);

  const maxDay = Math.max(1, ...salesByDay.map(([, v]) => v));

  return (
    <>
      <PageHeader
        title="Reports"
        description="Lightweight summaries across inventory and sales."
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="card">
          <div className="border-b border-slate-200 px-5 py-3 text-sm font-semibold">
            Stock value by location
          </div>
          {stockByLocation.length === 0 ? (
            <div className="px-5 py-6 text-center text-sm text-slate-500">
              No locations.
            </div>
          ) : (
            <table className="min-w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-2">Location</th>
                  <th className="px-5 py-2 text-right">Units</th>
                  <th className="px-5 py-2 text-right">Value (cost)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stockByLocation.map((row) => (
                  <tr key={row.id}>
                    <td className="px-5 py-2">{row.name}</td>
                    <td className="px-5 py-2 text-right">{row.totalQty}</td>
                    <td className="px-5 py-2 text-right">
                      {formatCurrency(row.valueAtCost)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card">
          <div className="border-b border-slate-200 px-5 py-3 text-sm font-semibold">
            Top products by revenue
          </div>
          {topProducts.length === 0 ? (
            <div className="px-5 py-6 text-center text-sm text-slate-500">
              No sales yet.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {topProducts.map((p) => (
                <li
                  key={p.productId}
                  className="flex items-center justify-between px-5 py-3 text-sm"
                >
                  <div>
                    <div className="font-medium">{p.name}</div>
                    <div className="text-xs text-slate-500">
                      {p.unitsSold} sold · last on{" "}
                      {p.lastSaleDate ? formatDate(p.lastSaleDate) : "—"}
                    </div>
                  </div>
                  <div className="font-semibold">
                    {formatCurrency(p.revenue)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card lg:col-span-2">
          <div className="border-b border-slate-200 px-5 py-3 text-sm font-semibold">
            Sales over time
          </div>
          {salesByDay.length === 0 ? (
            <div className="px-5 py-6 text-center text-sm text-slate-500">
              No sales yet.
            </div>
          ) : (
            <div className="space-y-2 px-5 py-4">
              {salesByDay.map(([day, total]) => (
                <div key={day} className="flex items-center gap-3 text-sm">
                  <div className="w-24 shrink-0 text-xs text-slate-500">
                    {formatDate(day)}
                  </div>
                  <div className="h-3 flex-1 rounded bg-slate-100">
                    <div
                      className="h-full rounded bg-brand-500"
                      style={{ width: `${(total / maxDay) * 100}%` }}
                    />
                  </div>
                  <div className="w-24 shrink-0 text-right font-medium">
                    {formatCurrency(total)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
