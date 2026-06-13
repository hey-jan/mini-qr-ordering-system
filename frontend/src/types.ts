export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string;
  image_url: string;
  is_available: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItem {
  id?: number;
  product_id: number;
  product_name: string;
  quantity: number;
  price: number;
}

export interface Order {
  id: string;
  table_number: number;
  customer_name: string;
  total_amount: number;
  payment_method: 'gcash' | 'card' | 'cash';
  payment_status: 'pending' | 'paid' | 'failed';
  order_status: 'pending' | 'preparing' | 'completed' | 'cancelled';
  notes?: string;
  created_at: string;
  items: OrderItem[];
}
