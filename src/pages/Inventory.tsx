import { useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Search, Download, Upload } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import Modal from "@/components/Modal";
import EmptyState from "@/components/EmptyState";
import { useStore } from "@/store/useStore";
import type { Product } from "@/types";
import { downloadFile, formatCurrency } from "@/lib/utils";
import { parseCsv, toCsv } from "@/lib/csv";

type FormState = Omit<Product, "id" | "createdAt">;

const emptyForm: FormState = {
  sku: "",
  name: "",
  category: "",
  unit: "unit",
  cost: 0,
  price: 0,
  reorderThreshold: 0,
  notes: "",
};

export default function Inventory() {
  const products = useStore((s) => s.products);
  const stock = useStore((s) => s.stock);
  const locations = useStore((s) => s.locations);
  const addProduct = useStore((s) => s.addProduct);
  const updateProduct = useStore((s) => s.updateProduct);
  const removeProduct = useStore((s) => s.removeProduct);
  const receiveStock = useStore((s) => s.receiveStock);
  const setStock = useStore((s) => s.setStock);
  const importBulk = useStore((s) => s.importBulk);

  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [open, setOpen] = useState(false);
  const [stockEditId, setStockEditId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      [p.name, p.sku, p.category].some((v) => v.toLowerCase().includes(q))
    );
  }, [products, query]);

  const totalQty = (productId: string) =>
    stock
      .filter((s) => s.productId === productId)
      .reduce((sum, s) => sum + s.quantity, 0);

  const openNew = () => {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      sku: p.sku,
      name: p.name,
      category: p.category,
      unit: p.unit,
      cost: p.cost,
      price: p.price,
      reorderThreshold: p.reorderThreshold,
      notes: p.notes,
    });
    setOpen(true);
  };

  const submit = () => {
    if (!form.name.trim() || !form.sku.trim()) return;
    if (editing) updateProduct(editing.id, form);
    else addProduct(form);
    setOpen(false);
  };

  const exportCsv = () => {
    const rows = products.map((p) => ({
      ...p,
      totalOnHand: totalQty(p.id),
    }));
    downloadFile(
      "cellgenics-products.csv",
      toCsv(rows, [
        "sku",
        "name",
        "category",
        "unit",
        "cost",
        "price",
        "reorderThreshold",
        "totalOnHand",
        "notes",
      ])
    );
  };

  const importCsv = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const rows = parseCsv(String(reader.result));
        const newProducts: Product[] = rows.map((r) => ({
          id: `imp_${r.sku}_${Math.random().toString(36).slice(2, 6)}`,
          sku: r.sku || "",
          name: r.name || r.sku || "Imported",
          category: r.category || "",
          unit: r.unit || "unit",
          cost: Number(r.cost) || 0,
          price: Number(r.price) || 0,
          reorderThreshold: Number(r.reorderThreshold) || 0,
          notes: r.notes || "",
          createdAt: new Date().toISOString(),
        }));
        importBulk({ products: [...products, ...newProducts] });
      } catch (e) {
        alert(`Import failed: ${(e as Error).message}`);
      }
    };
    reader.readAsText(file);
  };

  return (
    <>
      <PageHeader
        title="Inventory"
        description="Products and total quantities across all locations."
        actions={
          <>
            <label className="btn-secondary cursor-pointer">
              <Upload className="h-4 w-4" /> Import CSV
              <input
                type="file"
                accept=".csv"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) importCsv(f);
                  e.target.value = "";
                }}
              />
            </label>
            <button className="btn-secondary" onClick={exportCsv}>
              <Download className="h-4 w-4" /> Export CSV
            </button>
            <button className="btn-primary" onClick={openNew}>
              <Plus className="h-4 w-4" /> New product
            </button>
          </>
        }
      />

      <div className="card mb-4 flex items-center gap-2 px-3 py-2">
        <Search className="h-4 w-4 text-slate-400" />
        <input
          className="w-full bg-transparent text-sm outline-none"
          placeholder="Search by name, SKU or category…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No products yet"
          description="Add your first product to start tracking inventory."
          action={
            <button className="btn-primary" onClick={openNew}>
              <Plus className="h-4 w-4" /> New product
            </button>
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">Cost</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-right">On hand</th>
                <th className="px-4 py-3"> </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => {
                const total = totalQty(p.id);
                const low = total <= p.reorderThreshold;
                return (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-medium">{p.name}</div>
                      <div className="text-xs text-slate-500">
                        {p.sku} · per {p.unit}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {p.category || "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {formatCurrency(p.cost)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {formatCurrency(p.price)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        className={
                          "badge " +
                          (low
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-800")
                        }
                        onClick={() => setStockEditId(p.id)}
                        title="Click to manage stock by location"
                      >
                        {total} {p.unit}
                        {total === 1 ? "" : "s"}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          className="btn-ghost"
                          onClick={() => openEdit(p)}
                          aria-label="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          className="btn-ghost text-red-600 hover:bg-red-50"
                          onClick={() => {
                            if (
                              confirm(
                                `Delete "${p.name}"? This also removes its stock entries.`
                              )
                            )
                              removeProduct(p.id);
                          }}
                          aria-label="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit product" : "New product"}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button className="btn-primary" onClick={submit}>
              {editing ? "Save" : "Create"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              SKU
            </label>
            <input
              className="input"
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
              placeholder="CT-001"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Name
            </label>
            <input
              className="input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="CellTrak Reagent Kit"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Category
            </label>
            <input
              className="input"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              placeholder="Reagents"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Unit
            </label>
            <input
              className="input"
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
              placeholder="kit"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Cost
            </label>
            <input
              type="number"
              className="input"
              value={form.cost}
              onChange={(e) =>
                setForm({ ...form, cost: Number(e.target.value) })
              }
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Price
            </label>
            <input
              type="number"
              className="input"
              value={form.price}
              onChange={(e) =>
                setForm({ ...form, price: Number(e.target.value) })
              }
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Reorder threshold
            </label>
            <input
              type="number"
              className="input"
              value={form.reorderThreshold}
              onChange={(e) =>
                setForm({
                  ...form,
                  reorderThreshold: Number(e.target.value),
                })
              }
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Notes
            </label>
            <textarea
              className="input"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={stockEditId !== null}
        onClose={() => setStockEditId(null)}
        title="Manage stock by location"
        footer={
          <button
            className="btn-primary"
            onClick={() => setStockEditId(null)}
          >
            Done
          </button>
        }
      >
        {stockEditId && (
          <StockByLocationEditor
            productId={stockEditId}
            locations={locations}
            getQty={(lid) =>
              stock.find(
                (s) => s.productId === stockEditId && s.locationId === lid
              )?.quantity ?? 0
            }
            onSet={(lid, qty) => setStock(stockEditId, lid, qty)}
            onReceive={(lid, qty) =>
              receiveStock(stockEditId, lid, qty, "manual")
            }
          />
        )}
      </Modal>
    </>
  );
}

function StockByLocationEditor({
  productId,
  locations,
  getQty,
  onSet,
  onReceive,
}: {
  productId: string;
  locations: { id: string; name: string }[];
  getQty: (locationId: string) => number;
  onSet: (locationId: string, qty: number) => void;
  onReceive: (locationId: string, qty: number) => void;
}) {
  const [receiveAmounts, setReceiveAmounts] = useState<Record<string, string>>(
    {}
  );
  if (locations.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        Add a location first to assign stock.
      </p>
    );
  }
  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500">
        Set the on-hand quantity directly, or "Receive" to add new stock and
        log a movement (product id: <code>{productId}</code>).
      </p>
      <table className="min-w-full text-sm">
        <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="py-2">Location</th>
            <th className="py-2">On hand</th>
            <th className="py-2">Receive</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {locations.map((l) => (
            <tr key={l.id}>
              <td className="py-2">{l.name}</td>
              <td className="py-2">
                <input
                  type="number"
                  className="input w-24"
                  value={getQty(l.id)}
                  onChange={(e) =>
                    onSet(l.id, Math.max(0, Number(e.target.value)))
                  }
                />
              </td>
              <td className="py-2">
                <div className="flex gap-2">
                  <input
                    type="number"
                    className="input w-24"
                    placeholder="0"
                    value={receiveAmounts[l.id] ?? ""}
                    onChange={(e) =>
                      setReceiveAmounts({
                        ...receiveAmounts,
                        [l.id]: e.target.value,
                      })
                    }
                  />
                  <button
                    className="btn-secondary"
                    onClick={() => {
                      const n = Number(receiveAmounts[l.id]);
                      if (n > 0) {
                        onReceive(l.id, n);
                        setReceiveAmounts({ ...receiveAmounts, [l.id]: "" });
                      }
                    }}
                  >
                    Receive
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
