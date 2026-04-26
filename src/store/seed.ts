import type {
  Product,
  Location,
  StockItem,
  Sale,
  StockMovement,
  ApiEndpoint,
} from "@/types";

const now = () => new Date().toISOString();
const daysAgo = (n: number) =>
  new Date(Date.now() - n * 86400000).toISOString();

export const seedProducts: Product[] = [
  {
    id: "p_celltrak",
    sku: "CT-001",
    name: "CellTrak Reagent Kit",
    category: "Reagents",
    unit: "kit",
    cost: 120,
    price: 220,
    reorderThreshold: 5,
    notes: "Store at 4°C",
    createdAt: daysAgo(60),
  },
  {
    id: "p_buffer",
    sku: "BF-010",
    name: "Cell Buffer Solution 500mL",
    category: "Consumables",
    unit: "bottle",
    cost: 18,
    price: 39,
    reorderThreshold: 12,
    notes: "",
    createdAt: daysAgo(50),
  },
  {
    id: "p_vials",
    sku: "VL-2ML",
    name: "Cryogenic Vials 2mL",
    category: "Consumables",
    unit: "pack of 100",
    cost: 32,
    price: 68,
    reorderThreshold: 8,
    notes: "",
    createdAt: daysAgo(40),
  },
  {
    id: "p_microscope",
    sku: "EQ-MIC-01",
    name: "Bench Microscope (refurbished)",
    category: "Equipment",
    unit: "unit",
    cost: 850,
    price: 1450,
    reorderThreshold: 1,
    notes: "Includes 1y warranty",
    createdAt: daysAgo(30),
  },
  {
    id: "p_pcrkit",
    sku: "PCR-50",
    name: "PCR Master Mix (50 rxn)",
    category: "Reagents",
    unit: "kit",
    cost: 85,
    price: 165,
    reorderThreshold: 6,
    notes: "Frozen storage required",
    createdAt: daysAgo(20),
  },
];

export const seedLocations: Location[] = [
  {
    id: "l_lab_a",
    name: "Lab A — Cold Storage",
    address: "Cellgenics HQ · Floor 2",
    notes: "Fridge & freezer storage",
    createdAt: daysAgo(60),
  },
  {
    id: "l_lab_b",
    name: "Lab B — Bench",
    address: "Cellgenics HQ · Floor 2",
    notes: "Working consumables",
    createdAt: daysAgo(60),
  },
  {
    id: "l_warehouse",
    name: "Warehouse",
    address: "Cellgenics HQ · Floor 1",
    notes: "Bulk inventory",
    createdAt: daysAgo(60),
  },
];

export const seedStock: StockItem[] = [
  { productId: "p_celltrak", locationId: "l_lab_a", quantity: 8 },
  { productId: "p_celltrak", locationId: "l_warehouse", quantity: 14 },
  { productId: "p_buffer", locationId: "l_lab_b", quantity: 9 },
  { productId: "p_buffer", locationId: "l_warehouse", quantity: 26 },
  { productId: "p_vials", locationId: "l_lab_b", quantity: 4 },
  { productId: "p_vials", locationId: "l_warehouse", quantity: 10 },
  { productId: "p_microscope", locationId: "l_warehouse", quantity: 2 },
  { productId: "p_pcrkit", locationId: "l_lab_a", quantity: 3 },
];

export const seedSales: Sale[] = [
  {
    id: "s_001",
    date: daysAgo(10),
    customer: "Northshore Biotech",
    lines: [
      {
        productId: "p_celltrak",
        locationId: "l_warehouse",
        quantity: 2,
        unitPrice: 220,
      },
      {
        productId: "p_buffer",
        locationId: "l_warehouse",
        quantity: 4,
        unitPrice: 39,
      },
    ],
    total: 2 * 220 + 4 * 39,
    notes: "Net-30 invoice",
  },
  {
    id: "s_002",
    date: daysAgo(6),
    customer: "Vertex Labs",
    lines: [
      {
        productId: "p_pcrkit",
        locationId: "l_lab_a",
        quantity: 1,
        unitPrice: 165,
      },
    ],
    total: 165,
    notes: "",
  },
  {
    id: "s_003",
    date: daysAgo(2),
    customer: "Helix Diagnostics",
    lines: [
      {
        productId: "p_vials",
        locationId: "l_warehouse",
        quantity: 3,
        unitPrice: 68,
      },
      {
        productId: "p_microscope",
        locationId: "l_warehouse",
        quantity: 1,
        unitPrice: 1450,
      },
    ],
    total: 3 * 68 + 1450,
    notes: "Rush order",
  },
];

export const seedMovements: StockMovement[] = seedSales.flatMap((sale) =>
  sale.lines.map((line, idx) => ({
    id: `${sale.id}_m${idx}`,
    date: sale.date,
    productId: line.productId,
    locationId: line.locationId,
    delta: -line.quantity,
    reason: "sale" as const,
    reference: sale.id,
  }))
);

export const seedApiEndpoints: ApiEndpoint[] = [
  {
    id: "api_merged",
    name: "Unified Sales + Inventory Feed",
    url: "",
    method: "GET",
    resource: "merged",
    apiKey: "",
    enabled: true,
    createdAt: now(),
  },
];
