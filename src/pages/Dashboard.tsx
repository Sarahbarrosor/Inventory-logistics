import { Link } from "react-router-dom";
import {
  Package,
  MapPin,
  Receipt,
  AlertTriangle,
  DollarSign,
  TrendingUp,
} from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { useStore } from "@/store/useStore";
import { buildMergedFeed } from "@/lib/merged";
import { formatCurrency, formatDate } from "@/lib/utils";

function StatCard({
  label,
  value,
  icon: Icon,
  hint,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  hint?: string;
}) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <div className="text-sm font-medium text-slate-500">{label}</div>
        <Icon className="h-4 w-4 text-slate-400" />
      </div>
      <div className="mt-2 text-2xl font-semibold">{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </div>
  );
}

export default function Dashboard() {
  const products = useStore((s) => s.products);
  const locations = useStore((s) => s.locations);
  const stock = useStore((s) => s.stock);
  const sales = useStore((s) => s.sales);
  const movements = useStore((s) => s.movements);

  const feed = buildMergedFeed({ products, locations, stock, sales, movements });
  const lowStock = feed.products.filter((p) => p.isLowStock);
  const recentSales = feed.recentSales.slice(0, 5);
  const last30Revenue = sales
    .filter((s) => Date.now() - new Date(s.date).getTime() < 30 * 86400000)
    .reduce((sum, s) => sum + s.total, 0);

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="At-a-glance view of inventory, locations, and recent sales."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Products"
          value={String(feed.totals.products)}
          icon={Package}
          hint={`Across ${feed.totals.locations} locations`}
        />
        <StatCard
          label="Stock value (cost)"
          value={formatCurrency(feed.totals.stockValueAtCost)}
          icon={DollarSign}
          hint={`Retail: ${formatCurrency(feed.totals.stockValueAtPrice)}`}
        />
        <StatCard
          label="Revenue (30d)"
          value={formatCurrency(last30Revenue)}
          icon={TrendingUp}
          hint={`All-time: ${formatCurrency(feed.totals.revenue)}`}
        />
        <StatCard
          label="Low-stock items"
          value={String(lowStock.length)}
          icon={AlertTriangle}
          hint={lowStock.length ? "Action needed" : "All good"}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="card">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
            <h2 className="text-sm font-semibold">Low-stock alerts</h2>
            <Link to="/inventory" className="text-xs text-brand-700 hover:underline">
              View inventory
            </Link>
          </div>
          {lowStock.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-slate-500">
              No items below their reorder threshold.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {lowStock.map((p) => (
                <li
                  key={p.productId}
                  className="flex items-center justify-between px-5 py-3"
                >
                  <div>
                    <div className="text-sm font-medium">{p.name}</div>
                    <div className="text-xs text-slate-500">
                      {p.sku} · {p.totalOnHand} {p.unit}
                      {p.totalOnHand === 1 ? "" : "s"} on hand
                    </div>
                  </div>
                  <span className="badge bg-amber-100 text-amber-800">
                    Reorder ≤ {p.reorderThreshold}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
            <h2 className="text-sm font-semibold">Recent sales</h2>
            <Link to="/sales" className="text-xs text-brand-700 hover:underline">
              View all
            </Link>
          </div>
          {recentSales.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-slate-500">
              No sales yet — record one from the Sales page.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentSales.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between px-5 py-3"
                >
                  <div>
                    <div className="text-sm font-medium">
                      {s.customer || "Walk-in"}
                    </div>
                    <div className="text-xs text-slate-500">
                      {formatDate(s.date)} · {s.lineCount} item
                      {s.lineCount === 1 ? "" : "s"}
                    </div>
                  </div>
                  <div className="text-sm font-semibold">
                    {formatCurrency(s.total)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link
          to="/inventory"
          className="card flex items-center gap-3 p-5 transition hover:border-brand-300"
        >
          <Package className="h-5 w-5 text-brand-600" />
          <div>
            <div className="text-sm font-semibold">Add a product</div>
            <div className="text-xs text-slate-500">Manage products & stock</div>
          </div>
        </Link>
        <Link
          to="/locations"
          className="card flex items-center gap-3 p-5 transition hover:border-brand-300"
        >
          <MapPin className="h-5 w-5 text-brand-600" />
          <div>
            <div className="text-sm font-semibold">Add a location</div>
            <div className="text-xs text-slate-500">Track where things are</div>
          </div>
        </Link>
        <Link
          to="/sales"
          className="card flex items-center gap-3 p-5 transition hover:border-brand-300"
        >
          <Receipt className="h-5 w-5 text-brand-600" />
          <div>
            <div className="text-sm font-semibold">Record a sale</div>
            <div className="text-xs text-slate-500">
              Auto-decrements inventory
            </div>
          </div>
        </Link>
      </div>
    </>
  );
}
