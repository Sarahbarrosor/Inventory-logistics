import { useState } from "react";
import { Plus, Pencil, Trash2, ArrowRightLeft } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import Modal from "@/components/Modal";
import EmptyState from "@/components/EmptyState";
import { useStore } from "@/store/useStore";
import type { Location } from "@/types";

type FormState = Omit<Location, "id" | "createdAt">;

const emptyForm: FormState = { name: "", address: "", notes: "" };

export default function Locations() {
  const locations = useStore((s) => s.locations);
  const products = useStore((s) => s.products);
  const stock = useStore((s) => s.stock);
  const addLocation = useStore((s) => s.addLocation);
  const updateLocation = useStore((s) => s.updateLocation);
  const removeLocation = useStore((s) => s.removeLocation);
  const transferStock = useStore((s) => s.transferStock);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Location | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);

  const [transferOpen, setTransferOpen] = useState(false);
  const [transferForm, setTransferForm] = useState({
    productId: "",
    fromLocationId: "",
    toLocationId: "",
    quantity: 1,
  });

  const stockAt = (locationId: string) =>
    stock.filter((s) => s.locationId === locationId && s.quantity > 0);

  const productName = (id: string) =>
    products.find((p) => p.id === id)?.name ?? id;

  const openNew = () => {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  };

  const openEdit = (l: Location) => {
    setEditing(l);
    setForm({ name: l.name, address: l.address, notes: l.notes });
    setOpen(true);
  };

  const submit = () => {
    if (!form.name.trim()) return;
    if (editing) updateLocation(editing.id, form);
    else addLocation(form);
    setOpen(false);
  };

  const submitTransfer = () => {
    const r = transferStock(
      transferForm.productId,
      transferForm.fromLocationId,
      transferForm.toLocationId,
      Number(transferForm.quantity)
    );
    if (!r.ok) {
      alert(r.error);
      return;
    }
    setTransferOpen(false);
    setTransferForm({
      productId: "",
      fromLocationId: "",
      toLocationId: "",
      quantity: 1,
    });
  };

  return (
    <>
      <PageHeader
        title="Locations"
        description="Where your inventory physically lives. Click a location to see its stock."
        actions={
          <>
            <button
              className="btn-secondary"
              onClick={() => setTransferOpen(true)}
              disabled={locations.length < 2 || products.length === 0}
            >
              <ArrowRightLeft className="h-4 w-4" /> Transfer stock
            </button>
            <button className="btn-primary" onClick={openNew}>
              <Plus className="h-4 w-4" /> New location
            </button>
          </>
        }
      />

      {locations.length === 0 ? (
        <EmptyState
          title="No locations yet"
          description="Add the first place where you store inventory (lab, fridge, warehouse shelf...)."
          action={
            <button className="btn-primary" onClick={openNew}>
              <Plus className="h-4 w-4" /> New location
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {locations.map((l) => {
            const items = stockAt(l.id);
            return (
              <div key={l.id} className="card">
                <div className="flex items-start justify-between border-b border-slate-100 px-5 py-3">
                  <div>
                    <div className="font-semibold">{l.name}</div>
                    {l.address && (
                      <div className="text-xs text-slate-500">{l.address}</div>
                    )}
                    {l.notes && (
                      <div className="mt-1 text-xs text-slate-500">{l.notes}</div>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <button
                      className="btn-ghost"
                      onClick={() => openEdit(l)}
                      aria-label="Edit"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      className="btn-ghost text-red-600 hover:bg-red-50"
                      onClick={() => {
                        if (
                          confirm(
                            `Delete "${l.name}"? Its stock entries will be removed.`
                          )
                        )
                          removeLocation(l.id);
                      }}
                      aria-label="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                {items.length === 0 ? (
                  <div className="px-5 py-6 text-center text-sm text-slate-500">
                    No stock here yet.
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {items.map((s) => (
                      <li
                        key={`${s.productId}-${s.locationId}`}
                        className="flex items-center justify-between px-5 py-2 text-sm"
                      >
                        <span>{productName(s.productId)}</span>
                        <span className="font-medium">{s.quantity}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit location" : "New location"}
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
        <div className="grid grid-cols-1 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Name
            </label>
            <input
              className="input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Lab A — Cold Storage"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Address
            </label>
            <input
              className="input"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <div>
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
        open={transferOpen}
        onClose={() => setTransferOpen(false)}
        title="Transfer stock between locations"
        footer={
          <>
            <button
              className="btn-secondary"
              onClick={() => setTransferOpen(false)}
            >
              Cancel
            </button>
            <button className="btn-primary" onClick={submitTransfer}>
              Transfer
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Product
            </label>
            <select
              className="input"
              value={transferForm.productId}
              onChange={(e) =>
                setTransferForm({ ...transferForm, productId: e.target.value })
              }
            >
              <option value="">Select product…</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              From
            </label>
            <select
              className="input"
              value={transferForm.fromLocationId}
              onChange={(e) =>
                setTransferForm({
                  ...transferForm,
                  fromLocationId: e.target.value,
                })
              }
            >
              <option value="">Select…</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              To
            </label>
            <select
              className="input"
              value={transferForm.toLocationId}
              onChange={(e) =>
                setTransferForm({
                  ...transferForm,
                  toLocationId: e.target.value,
                })
              }
            >
              <option value="">Select…</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Quantity
            </label>
            <input
              type="number"
              className="input"
              min={1}
              value={transferForm.quantity}
              onChange={(e) =>
                setTransferForm({
                  ...transferForm,
                  quantity: Number(e.target.value),
                })
              }
            />
          </div>
        </div>
      </Modal>
    </>
  );
}
