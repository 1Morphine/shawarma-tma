import { createContext, useContext } from 'react';
import type { MenuItem } from '../types';

export type CartMap = Record<number, number>;

export interface CartEntry {
  item: MenuItem;
  qty: number;
}

export interface CartContextValue {
  cart: CartMap;
  entries: CartEntry[];
  totalCount: number;
  totalPrice: number;
  hasUnavailable: boolean;
  getQty: (itemId: number) => number;
  increment: (itemId: number) => void;
  decrement: (itemId: number) => void;
  removeItem: (itemId: number) => void;
  clearCart: () => void;
}

export const CartContext = createContext<CartContextValue | null>(null);

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}
