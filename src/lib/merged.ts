import type {
  Product,
  Location,
  StockItem,
  Sale,
  StockMovement,
} from "@/types";

export type MergedProductRow = {
  productId: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  cost: number;
  price: number;
  reorderThreshold: number;
  totalOnHand: number;
  byLocation: { locationId: string; locationName: string; quantity: number }[];
  unitsSold: number;
  revenue: number;
  lastSaleDate: string | null;
  stockValueAtCost: number;
  stockValueAtPrice: number;
  isLowStock: boolean;
};

export type MergedFeed = {
  generatedAt: string;
  totals: {
    products: number;
    locations: number;
    sales: number;
    revenue: number;
    stockValueAtCost: number;
    stockValueAtPrice: number;
  };
  products: MergedProductRow[];
  recentSales: {
    id: string;
    date: string;
    customer: string;
    total: number;
    lineCount: number;
  }[];
};

export function buildMergedFeed(args: {
  products: Product[];
  locations: Location[];
  stock: StockItem[];
  sales: Sale[];
  movements: StockMovement[];
}): MergedFeed {
  const { products, locations, stock, sales } = args;
  const locName = (id: string) =>
    locations.find((l) => l.id === id)?.name ?? id;

  const rows: MergedProductRow[] = products.map((p) => {
    const stockRows = stock.filter((s) => s.productId === p.id);
    const totalOnHand = stockRows.reduce((sum, s) => sum + s.quantity, 0);
    const byLocation = stockRows.map((s) => ({
      locationId: s.locationId,
      locationName: locName(s.locationId),
      quantity: s.quantity,
    }));

    let unitsSold = 0;
    let revenue = 0;
    let lastSaleDate: string | null = null;
    for (const sale of sales) {
      for (const line of sale.lines) {
        if (line.productId !== p.id) continue;
        unitsSold += line.quantity;
        revenue += line.quantity * line.unitPrice;
        if (!lastSaleDate || sale.date > lastSaleDate) lastSaleDate = sale.date;
      }
    }
    return {
      productId: p.id,
      sku: p.sku,
      name: p.name,
      category: p.category,
      unit: p.unit,
      cost: p.cost,
      price: p.price,
      reorderThreshold: p.reorderThreshold,
      totalOnHand,
      byLocation,
      unitsSold,
      revenue,
      lastSaleDate,
      stockValueAtCost: totalOnHand * p.cost,
      stockValueAtPrice: totalOnHand * p.price,
      isLowStock: totalOnHand <= p.reorderThreshold,
    };
  });

  const totals = {
    products: products.length,
    locations: locations.length,
    sales: sales.length,
    revenue: sales.reduce((sum, s) => sum + s.total, 0),
    stockValueAtCost: rows.reduce((sum, r) => sum + r.stockValueAtCost, 0),
    stockValueAtPrice: rows.reduce((sum, r) => sum + r.stockValueAtPrice, 0),
  };

  const recentSales = [...sales]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 10)
    .map((s) => ({
      id: s.id,
      date: s.date,
      customer: s.customer,
      total: s.total,
      lineCount: s.lines.length,
    }));

  return {
    generatedAt: new Date().toISOString(),
    totals,
    products: rows,
    recentSales,
  };
}
