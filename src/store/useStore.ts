import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  Product,
  Location,
  StockItem,
  Sale,
  SaleLine,
  StockMovement,
  ApiEndpoint,
} from "@/types";
import {
  seedProducts,
  seedLocations,
  seedStock,
  seedSales,
  seedMovements,
  seedApiEndpoints,
} from "./seed";
import { todayIso, uid } from "@/lib/utils";

type State = {
  products: Product[];
  locations: Location[];
  stock: StockItem[];
  sales: Sale[];
  movements: StockMovement[];
  apiEndpoints: ApiEndpoint[];
};

type Actions = {
  addProduct: (p: Omit<Product, "id" | "createdAt">) => Product;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  removeProduct: (id: string) => void;

  addLocation: (l: Omit<Location, "id" | "createdAt">) => Location;
  updateLocation: (id: string, patch: Partial<Location>) => void;
  removeLocation: (id: string) => void;

  setStock: (productId: string, locationId: string, quantity: number) => void;
  receiveStock: (
    productId: string,
    locationId: string,
    quantity: number,
    reference?: string
  ) => void;
  transferStock: (
    productId: string,
    fromLocationId: string,
    toLocationId: string,
    quantity: number
  ) => { ok: boolean; error?: string };
  adjustStock: (
    productId: string,
    locationId: string,
    delta: number,
    reference?: string
  ) => void;

  recordSale: (input: {
    date?: string;
    customer: string;
    lines: SaleLine[];
    notes?: string;
  }) => { ok: boolean; sale?: Sale; error?: string };
  removeSale: (id: string) => void;

  addApiEndpoint: (
    e: Omit<ApiEndpoint, "id" | "createdAt">
  ) => ApiEndpoint;
  updateApiEndpoint: (id: string, patch: Partial<ApiEndpoint>) => void;
  removeApiEndpoint: (id: string) => void;

  resetToSeed: () => void;
  clearAll: () => void;
  importBulk: (data: Partial<State>) => void;
};

const initial: State = {
  products: seedProducts,
  locations: seedLocations,
  stock: seedStock,
  sales: seedSales,
  movements: seedMovements,
  apiEndpoints: seedApiEndpoints,
};

export const useStore = create<State & Actions>()(
  persist(
    (set, get) => ({
      ...initial,

      addProduct: (p) => {
        const product: Product = {
          ...p,
          id: uid("p"),
          createdAt: todayIso(),
        };
        set((s) => ({ products: [...s.products, product] }));
        return product;
      },
      updateProduct: (id, patch) =>
        set((s) => ({
          products: s.products.map((p) =>
            p.id === id ? { ...p, ...patch } : p
          ),
        })),
      removeProduct: (id) =>
        set((s) => ({
          products: s.products.filter((p) => p.id !== id),
          stock: s.stock.filter((st) => st.productId !== id),
        })),

      addLocation: (l) => {
        const loc: Location = {
          ...l,
          id: uid("l"),
          createdAt: todayIso(),
        };
        set((s) => ({ locations: [...s.locations, loc] }));
        return loc;
      },
      updateLocation: (id, patch) =>
        set((s) => ({
          locations: s.locations.map((l) =>
            l.id === id ? { ...l, ...patch } : l
          ),
        })),
      removeLocation: (id) =>
        set((s) => ({
          locations: s.locations.filter((l) => l.id !== id),
          stock: s.stock.filter((st) => st.locationId !== id),
        })),

      setStock: (productId, locationId, quantity) =>
        set((s) => {
          const idx = s.stock.findIndex(
            (st) => st.productId === productId && st.locationId === locationId
          );
          if (idx === -1) {
            return {
              stock: [...s.stock, { productId, locationId, quantity }],
            };
          }
          const next = [...s.stock];
          next[idx] = { ...next[idx], quantity };
          return { stock: next };
        }),

      receiveStock: (productId, locationId, quantity, reference = "") => {
        if (quantity <= 0) return;
        const current =
          get().stock.find(
            (s) => s.productId === productId && s.locationId === locationId
          )?.quantity ?? 0;
        get().setStock(productId, locationId, current + quantity);
        set((s) => ({
          movements: [
            ...s.movements,
            {
              id: uid("mv"),
              date: todayIso(),
              productId,
              locationId,
              delta: quantity,
              reason: "receive",
              reference,
            },
          ],
        }));
      },

      adjustStock: (productId, locationId, delta, reference = "") => {
        const current =
          get().stock.find(
            (s) => s.productId === productId && s.locationId === locationId
          )?.quantity ?? 0;
        const next = Math.max(0, current + delta);
        get().setStock(productId, locationId, next);
        set((s) => ({
          movements: [
            ...s.movements,
            {
              id: uid("mv"),
              date: todayIso(),
              productId,
              locationId,
              delta: next - current,
              reason: "adjust",
              reference,
            },
          ],
        }));
      },

      transferStock: (productId, fromLocationId, toLocationId, quantity) => {
        if (quantity <= 0) return { ok: false, error: "Quantity must be > 0" };
        if (fromLocationId === toLocationId)
          return { ok: false, error: "Source and destination are the same" };
        const fromQty =
          get().stock.find(
            (s) =>
              s.productId === productId && s.locationId === fromLocationId
          )?.quantity ?? 0;
        if (fromQty < quantity)
          return { ok: false, error: "Not enough stock at source" };
        const toQty =
          get().stock.find(
            (s) => s.productId === productId && s.locationId === toLocationId
          )?.quantity ?? 0;
        get().setStock(productId, fromLocationId, fromQty - quantity);
        get().setStock(productId, toLocationId, toQty + quantity);
        const ref = uid("tx");
        set((s) => ({
          movements: [
            ...s.movements,
            {
              id: uid("mv"),
              date: todayIso(),
              productId,
              locationId: fromLocationId,
              delta: -quantity,
              reason: "transfer",
              reference: ref,
            },
            {
              id: uid("mv"),
              date: todayIso(),
              productId,
              locationId: toLocationId,
              delta: quantity,
              reason: "transfer",
              reference: ref,
            },
          ],
        }));
        return { ok: true };
      },

      recordSale: ({ date, customer, lines, notes }) => {
        if (!lines.length) return { ok: false, error: "No line items" };
        for (const line of lines) {
          const onHand =
            get().stock.find(
              (s) =>
                s.productId === line.productId &&
                s.locationId === line.locationId
            )?.quantity ?? 0;
          if (onHand < line.quantity) {
            const product = get().products.find(
              (p) => p.id === line.productId
            );
            return {
              ok: false,
              error: `Not enough stock for ${product?.name ?? line.productId} at chosen location (${onHand} on hand, ${line.quantity} requested).`,
            };
          }
        }
        const sale: Sale = {
          id: uid("s"),
          date: date ?? todayIso(),
          customer,
          lines,
          total: lines.reduce(
            (sum, l) => sum + l.quantity * l.unitPrice,
            0
          ),
          notes: notes ?? "",
        };
        for (const line of lines) {
          const onHand =
            get().stock.find(
              (s) =>
                s.productId === line.productId &&
                s.locationId === line.locationId
            )?.quantity ?? 0;
          get().setStock(
            line.productId,
            line.locationId,
            onHand - line.quantity
          );
        }
        set((s) => ({
          sales: [sale, ...s.sales],
          movements: [
            ...s.movements,
            ...lines.map((line, idx) => ({
              id: `${sale.id}_m${idx}`,
              date: sale.date,
              productId: line.productId,
              locationId: line.locationId,
              delta: -line.quantity,
              reason: "sale" as const,
              reference: sale.id,
            })),
          ],
        }));
        return { ok: true, sale };
      },
      removeSale: (id) =>
        set((s) => ({
          sales: s.sales.filter((sale) => sale.id !== id),
          movements: s.movements.filter((m) => m.reference !== id),
        })),

      addApiEndpoint: (e) => {
        const endpoint: ApiEndpoint = {
          ...e,
          id: uid("api"),
          createdAt: todayIso(),
        };
        set((s) => ({ apiEndpoints: [...s.apiEndpoints, endpoint] }));
        return endpoint;
      },
      updateApiEndpoint: (id, patch) =>
        set((s) => ({
          apiEndpoints: s.apiEndpoints.map((e) =>
            e.id === id ? { ...e, ...patch } : e
          ),
        })),
      removeApiEndpoint: (id) =>
        set((s) => ({
          apiEndpoints: s.apiEndpoints.filter((e) => e.id !== id),
        })),

      resetToSeed: () => set(() => ({ ...initial })),
      clearAll: () =>
        set(() => ({
          products: [],
          locations: [],
          stock: [],
          sales: [],
          movements: [],
          apiEndpoints: [],
        })),
      importBulk: (data) =>
        set((s) => ({
          products: data.products ?? s.products,
          locations: data.locations ?? s.locations,
          stock: data.stock ?? s.stock,
          sales: data.sales ?? s.sales,
          movements: data.movements ?? s.movements,
          apiEndpoints: data.apiEndpoints ?? s.apiEndpoints,
        })),
    }),
    { name: "cellgenics-inventory" }
  )
);

export const selectQtyAt = (
  productId: string,
  locationId: string
): ((state: State) => number) =>
  (state) =>
    state.stock.find(
      (s) => s.productId === productId && s.locationId === locationId
    )?.quantity ?? 0;

export const selectTotalQty = (productId: string) => (state: State) =>
  state.stock
    .filter((s) => s.productId === productId)
    .reduce((sum, s) => sum + s.quantity, 0);
