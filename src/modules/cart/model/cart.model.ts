export interface CartItem {
  product_id: string;
  quantity: number;
  name: string;
  price: number;
  image_url: string | null;
  subtotal: number;
}

export interface Cart {
  user_id: string;
  items: CartItem[];
  total: number;
  item_count: number;
  updated_at: string;
}
