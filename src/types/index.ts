import { z } from "zod";

export const ProductSchema = z.object({
  id: z.string(),
  sku: z.string().min(1),
  name: z.string().min(1),
  category: z.string().default(""),
  unit: z.string().default("unit"),
  cost: z.number().nonnegative().default(0),
  price: z.number().nonnegative().default(0),
  reorderThreshold: z.number().nonnegative().default(0),
  notes: z.string().default(""),
  createdAt: z.string(),
});
export type Product = z.infer<typeof ProductSchema>;

export const LocationSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  address: z.string().default(""),
  notes: z.string().default(""),
  createdAt: z.string(),
});
export type Location = z.infer<typeof LocationSchema>;

export const StockItemSchema = z.object({
  productId: z.string(),
  locationId: z.string(),
  quantity: z.number().nonnegative(),
});
export type StockItem = z.infer<typeof StockItemSchema>;

export const SaleLineSchema = z.object({
  productId: z.string(),
  locationId: z.string(),
  quantity: z.number().positive(),
  unitPrice: z.number().nonnegative(),
});
export type SaleLine = z.infer<typeof SaleLineSchema>;

export const SaleSchema = z.object({
  id: z.string(),
  date: z.string(),
  customer: z.string().default(""),
  lines: z.array(SaleLineSchema).min(1),
  total: z.number().nonnegative(),
  notes: z.string().default(""),
});
export type Sale = z.infer<typeof SaleSchema>;

export const StockMovementSchema = z.object({
  id: z.string(),
  date: z.string(),
  productId: z.string(),
  locationId: z.string(),
  delta: z.number(),
  reason: z.enum(["receive", "sale", "transfer", "adjust"]),
  reference: z.string().default(""),
});
export type StockMovement = z.infer<typeof StockMovementSchema>;

export const ApiEndpointSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  url: z.string().url().or(z.literal("")),
  method: z.enum(["GET", "POST", "PUT", "DELETE"]).default("GET"),
  resource: z.enum(["merged", "products", "locations", "sales", "stock"]),
  apiKey: z.string().default(""),
  enabled: z.boolean().default(true),
  createdAt: z.string(),
});
export type ApiEndpoint = z.infer<typeof ApiEndpointSchema>;
