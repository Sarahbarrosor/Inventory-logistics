import { useMemo, useState } from "react";
import { Plus, Trash2, Receipt } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import Modal from "@/components/Modal";
import EmptyState from "@/components/EmptyState";
import { useStore } from "@/store/useStore";
import type { SaleLine } from "@/types";
import { formatCurrency, formatDateTime } from "@/lib/utils";

type LineDraft = SaleLine & { tempId: string };

export default function Sales() {
  const products = useStore((s) => s.products);
  const locations = useStore((s) => s.locations);
  const stock = useStore((s) => s.stock);
  const sales = useStore((s) => s.sales);
  const recordSale = useStore((s) => s.recordSale);
  const removeSale = useStore((s) => s.removeSale);

  const [open, setOpen] = useState(false);
  const [customer, setCustomer] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<LineDraft[]>([]);
  const [error, setError] = useState<string | null>(null);

  const productById = useMemo(
    () => Object.fromEntries(products.map((p) => [p.id, p])),
    [products]
  );
  const locationById = useMemo(
    () => Object.fromEntries(locations.map((l) => [l.id, l])),
    [locations]
  );

  const onHand = (productId: string, locationId: string) =>
    stock.find(
      (s) => s.productId === productId && s.locationId === locationId
    )?.quantity ?? 0;

  const addLine = () => {
    setLines([
      ...lines,
      {
        tempId: Math.random().toString(36).slice(2, 8),
        productId: products[0]?.id ?? "",
        locationId: locations[0]?.id ?? "",
        quantity: 1,
        unitPrice: products[0]?.price ?? 0,
      },
    ]);
  };

  const updateLine = (id: string, patch: Partial<LineDraft>) =>
    setLines((prev) =>
      prev.map((l) => (l.tempId === id ? { ...l, ...patch } : l))
    );

  const removeLine = (id: string) =>
    setLines((prev) => prev.filter((l) => l.tempId !== id));

  const total = lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0);

  const submit = () => {
    setError(null);
    if (lines.length === 0) {
      setError("Add at least one line item.");
      return;
    }
    const r = recordSale({
      customer,
      notes,
      lines: lines.map(({ tempId: _t, ...l }) => l),
    });
    if (!r.ok) {
      setError(r.error ?? "Could not record sale.");
      return;
    }
    setOpen(false);
    setCustomer("");
    setNotes("");
    setLines([]);
  };

  const startNew = () => {
    setCustomer("");
    setNotes("");
    setLines([]);
    setError(null);
    setOpen(true);
  };

  const canCreate = products.length > 0 && locations.length > 0;

  return (
    <>
      <PageHeader
        title="Sales"
        description="Recording a sale automatically decrements stock at the chosen location."
        actions={
          <button
            className="btn-primary"
            onClick={startNew}
            disabled={!canCreate}
            title={
              !canCreate
                ? "Add at least one product and one location first"
                : ""
            }
          >
            <Plus className="h-4 w-4" /> New sale
          </button>
        }
      />

      {sales.length === 0 ? (
        <EmptyState
          title="No sales yet"
          description="Record your first sale and we'll handle the inventory math."
          action={
            <button
              className="btn-primary"
              onClick={startNew}
              disabled={!canCreate}
            >
              <Plus className="h-4 w-4" /> New sale
            </button>
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3"> </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sales.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 align-top">
                    <div>{formatDateTime(s.date)}</div>
                    <div className="text-xs text-slate-500">{s.id}</div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="font-medium">
                      {s.customer || "Walk-in"}
                    </div>
                    {s.notes && (
                      <div className="text-xs text-slate-500">{s.notes}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 align-top">
                    <ul className="space-y-0.5 text-xs">
                      {s.lines.map((l, i) => (
                        <li key={i}>
                          {l.quantity} × {productById[l.productId]?.name ?? l.productId}
                          <span className="text-slate-500">
                            {" "}
                            @ {formatCurrency(l.unitPrice)} —{" "}
                            {locationById[l.locationId]?.name ?? l.locationId}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className="px-4 py-3 text-right align-top font-semibold">
                    {formatCurrency(s.total)}
                  </td>
                  <td className="px-4 py-3 align-top">
                    <button
                      className="btn-ghost text-red-600 hover:bg-red-50"
                      onClick={() => {
                        if (
                          confirm(
                            "Delete this sale? Stock won't be automatically restored."
                          )
                        )
                          removeSale(s.id);
                      }}
                      aria-label="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Record a sale"
        wide
        footer={
          <>
            <button className="btn-secondary" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button className="btn-primary" onClick={submit}>
              <Receipt className="h-4 w-4" /> Record sale
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Customer
            </label>
            <input
              className="input"
              value={customer}
              onChange={(e) => setCustomer(e.target.value)}
              placeholder="Customer name"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Notes
            </label>
            <input
              className="input"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional"
            />
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-semibold">Line items</h3>
            <button className="btn-secondary" onClick={addLine}>
              <Plus className="h-4 w-4" /> Add line
            </button>
          </div>
          {lines.length === 0 ? (
            <p className="rounded-md border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500">
              No items yet. Click "Add line".
            </p>
          ) : (
            <table className="min-w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="py-2">Product</th>
                  <th className="py-2">Location</th>
                  <th className="py-2">Qty</th>
                  <th className="py-2">Unit price</th>
                  <th className="py-2 text-right">Line total</th>
                  <th />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lines.map((l) => {
                  const oh = onHand(l.productId, l.locationId);
                  return (
                    <tr key={l.tempId}>
                      <td className="py-2 pr-2">
                        <select
                          className="input"
                          value={l.productId}
                          onChange={(e) => {
                            const p = productById[e.target.value];
                            updateLine(l.tempId, {
                              productId: e.target.value,
                              unitPrice: p?.price ?? l.unitPrice,
                            });
                          }}
                        >
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 pr-2">
                        <select
                          className="input"
                          value={l.locationId}
                          onChange={(e) =>
                            updateLine(l.tempId, {
                              locationId: e.target.value,
                            })
                          }
                        >
                          {locations.map((loc) => (
                            <option key={loc.id} value={loc.id}>
                              {loc.name}
                            </option>
                          ))}
                        </select>
                        <div className="mt-1 text-[11px] text-slate-500">
                          On hand: {oh}
                        </div>
                      </td>
                      <td className="py-2 pr-2">
                        <input
                          type="number"
                          min={1}
                          className="input w-20"
                          value={l.quantity}
                          onChange={(e) =>
                            updateLine(l.tempId, {
                              quantity: Number(e.target.value),
                            })
                          }
                        />
                      </td>
                      <td className="py-2 pr-2">
                        <input
                          type="number"
                          min={0}
                          className="input w-24"
                          value={l.unitPrice}
                          onChange={(e) =>
                            updateLine(l.tempId, {
                              unitPrice: Number(e.target.value),
                            })
                          }
                        />
                      </td>
                      <td className="py-2 text-right font-medium">
                        {formatCurrency(l.quantity * l.unitPrice)}
                      </td>
                      <td className="py-2 pl-2">
                        <button
                          className="btn-ghost text-red-600 hover:bg-red-50"
                          onClick={() => removeLine(l.tempId)}
                          aria-label="Remove"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={4} className="pt-3 text-right font-semibold">
                    Total
                  </td>
                  <td className="pt-3 text-right font-semibold">
                    {formatCurrency(total)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          )}
        </div>

        {error && (
          <div className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}
      </Modal>
    </>
  );
}
