import { useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  Copy,
  Download,
  Pencil,
  Plug,
  RefreshCw,
} from "lucide-react";
import PageHeader from "@/components/PageHeader";
import Modal from "@/components/Modal";
import EmptyState from "@/components/EmptyState";
import { useStore } from "@/store/useStore";
import type { ApiEndpoint } from "@/types";
import { buildMergedFeed } from "@/lib/merged";
import { downloadFile, formatDateTime } from "@/lib/utils";

type Resource = ApiEndpoint["resource"];

const RESOURCES: { value: Resource; label: string; description: string }[] = [
  {
    value: "merged",
    label: "Unified Feed (sales + inventory)",
    description:
      "Single denormalized feed: every product with on-hand stock per location, units sold, revenue, and stock value.",
  },
  {
    value: "products",
    label: "Products",
    description: "Raw product catalog.",
  },
  {
    value: "locations",
    label: "Locations",
    description: "Physical storage places.",
  },
  {
    value: "stock",
    label: "Stock",
    description: "Quantities per product per location.",
  },
  { value: "sales", label: "Sales", description: "Sale records with line items." },
];

type FormState = Omit<ApiEndpoint, "id" | "createdAt">;

const emptyForm: FormState = {
  name: "",
  url: "",
  method: "GET",
  resource: "merged",
  apiKey: "",
  enabled: true,
};

export default function Integrations() {
  const products = useStore((s) => s.products);
  const locations = useStore((s) => s.locations);
  const stock = useStore((s) => s.stock);
  const sales = useStore((s) => s.sales);
  const movements = useStore((s) => s.movements);
  const apiEndpoints = useStore((s) => s.apiEndpoints);
  const addApiEndpoint = useStore((s) => s.addApiEndpoint);
  const updateApiEndpoint = useStore((s) => s.updateApiEndpoint);
  const removeApiEndpoint = useStore((s) => s.removeApiEndpoint);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ApiEndpoint | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [previewResource, setPreviewResource] = useState<Resource>("merged");
  const [refreshKey, setRefreshKey] = useState(0);

  const payload = useMemo(() => {
    void refreshKey;
    switch (previewResource) {
      case "merged":
        return buildMergedFeed({
          products,
          locations,
          stock,
          sales,
          movements,
        });
      case "products":
        return products;
      case "locations":
        return locations;
      case "stock":
        return stock.map((s) => ({
          ...s,
          productName: products.find((p) => p.id === s.productId)?.name,
          locationName: locations.find((l) => l.id === s.locationId)?.name,
        }));
      case "sales":
        return sales;
    }
  }, [previewResource, products, locations, stock, sales, movements, refreshKey]);

  const json = useMemo(() => JSON.stringify(payload, null, 2), [payload]);

  const openNew = () => {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  };
  const openEdit = (e: ApiEndpoint) => {
    setEditing(e);
    setForm({
      name: e.name,
      url: e.url,
      method: e.method,
      resource: e.resource,
      apiKey: e.apiKey,
      enabled: e.enabled,
    });
    setOpen(true);
  };
  const submit = () => {
    if (!form.name.trim()) return;
    if (editing) updateApiEndpoint(editing.id, form);
    else addApiEndpoint(form);
    setOpen(false);
  };

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(json);
    } catch {
      alert("Could not copy — your browser may block clipboard access.");
    }
  };

  const downloadJson = () => {
    downloadFile(
      `cellgenics-${previewResource}.json`,
      json,
      "application/json"
    );
  };

  return (
    <>
      <PageHeader
        title="Integrations / API"
        description="Configure external API hooks and preview the merged sales + inventory feed your future backend will expose."
        actions={
          <button className="btn-primary" onClick={openNew}>
            <Plus className="h-4 w-4" /> New endpoint
          </button>
        }
      />

      <div className="mb-6 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
        <strong>Phase 1 note:</strong> endpoints are saved locally and not yet
        called over the network. The "Preview" panel below shows the exact JSON
        shape that your backend should return for each resource — this is the
        contract we'll wire up in Phase 2.
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
            <h2 className="text-sm font-semibold">Configured endpoints</h2>
          </div>
          {apiEndpoints.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No endpoints yet"
                description="Add an external API to push or pull merged data."
                action={
                  <button className="btn-primary" onClick={openNew}>
                    <Plus className="h-4 w-4" /> New endpoint
                  </button>
                }
              />
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {apiEndpoints.map((e) => (
                <li key={e.id} className="px-5 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Plug className="h-4 w-4 text-brand-600" />
                        <div className="truncate font-medium">{e.name}</div>
                        <span
                          className={
                            "badge " +
                            (e.enabled
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-100 text-slate-600")
                          }
                        >
                          {e.enabled ? "enabled" : "disabled"}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {e.method} ·{" "}
                        {RESOURCES.find((r) => r.value === e.resource)?.label}
                      </div>
                      {e.url && (
                        <div className="mt-1 break-all text-xs text-slate-500">
                          {e.url}
                        </div>
                      )}
                      <div className="mt-1 text-[11px] text-slate-400">
                        Added {formatDateTime(e.createdAt)}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button
                        className="btn-ghost"
                        onClick={() => openEdit(e)}
                        aria-label="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        className="btn-ghost text-red-600 hover:bg-red-50"
                        onClick={() => {
                          if (confirm(`Delete endpoint "${e.name}"?`))
                            removeApiEndpoint(e.id);
                        }}
                        aria-label="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card lg:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3">
            <div>
              <h2 className="text-sm font-semibold">API preview</h2>
              <p className="text-xs text-slate-500">
                {RESOURCES.find((r) => r.value === previewResource)?.description}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                className="input w-auto"
                value={previewResource}
                onChange={(e) =>
                  setPreviewResource(e.target.value as Resource)
                }
              >
                {RESOURCES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              <button
                className="btn-secondary"
                onClick={() => setRefreshKey((k) => k + 1)}
                title="Refresh preview"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
              <button className="btn-secondary" onClick={copyJson}>
                <Copy className="h-4 w-4" /> Copy
              </button>
              <button className="btn-secondary" onClick={downloadJson}>
                <Download className="h-4 w-4" /> Download
              </button>
            </div>
          </div>
          <pre className="max-h-[28rem] overflow-auto px-5 py-4 text-xs leading-relaxed text-slate-700">
            {json}
          </pre>
        </div>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit endpoint" : "New API endpoint"}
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
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Name
            </label>
            <input
              className="input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Shopify sync, ERP feed, etc."
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Resource
            </label>
            <select
              className="input"
              value={form.resource}
              onChange={(e) =>
                setForm({ ...form, resource: e.target.value as Resource })
              }
            >
              {RESOURCES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Method
            </label>
            <select
              className="input"
              value={form.method}
              onChange={(e) =>
                setForm({
                  ...form,
                  method: e.target.value as ApiEndpoint["method"],
                })
              }
            >
              <option>GET</option>
              <option>POST</option>
              <option>PUT</option>
              <option>DELETE</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-600">
              URL
            </label>
            <input
              className="input"
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
              placeholder="https://api.example.com/cellgenics/feed"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-600">
              API key (stored locally only)
            </label>
            <input
              className="input"
              value={form.apiKey}
              onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
              placeholder="Optional"
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) =>
                setForm({ ...form, enabled: e.target.checked })
              }
            />
            Enabled
          </label>
        </div>
      </Modal>
    </>
  );
}
