export interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  category: string;
  image_url: string | null;
  is_active: number; // SQLite uses 0/1 for boolean
  created_at: string;
  updated_at: string;
}

export type ProductView = Omit<Product, "is_active"> & { is_active: boolean };

export function toProductView(p: Product): ProductView {
  return { ...p, is_active: p.is_active === 1 };
}
