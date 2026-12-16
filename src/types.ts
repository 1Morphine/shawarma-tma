export interface Me {
  id: number;
  firstName: string;
  isAdmin: boolean;
}

export interface Category {
  id: number;
  name: string;
  sort: number;
  isHidden: boolean;
}

export interface MenuItem {
  id: number;
  categoryId: number;
  name: string;
  description: string;
  photoUrl: string | null;
  price: number;
  isAvailable: boolean;
  isHidden: boolean;
  sort: number;
}

export interface MenuResponse {
  categories: Category[];
  items: MenuItem[];
}

export type DeliveryType = 'delivery' | 'pickup';

export type PaymentType = 'cash' | 'card' | 'qr' | 'transfer';

export type OrderStatus =
  | 'new'
  | 'accepted'
  | 'cooking'
  | 'delivering'
  | 'done'
  | 'cancelled';

export interface OrderItem {
  id: number;
  itemId: number | null;
  name: string;
  price: number;
  qty: number;
}

export interface Order {
  id: number;
  tgUserId: number;
  customerName: string;
  phone: string;
  deliveryType: DeliveryType;
  address: string | null;
  paymentType: PaymentType | null;
  comment: string;
  status: OrderStatus;
  total: number;
  notifyError?: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
}

export interface CreateOrderPayload {
  items: Array<{ itemId: number; qty: number }>;
  deliveryType: DeliveryType;
  phone: string;
  address?: string;
  paymentType?: PaymentType;
  comment?: string;
}
