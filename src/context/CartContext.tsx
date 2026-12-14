import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { hapticImpact } from '../telegram';
import {
  CartContext,
  type CartContextValue,
  type CartEntry,
  type CartMap,
} from './cartStore';
import { useMenu } from './menuStore';

const CART_STORAGE_KEY = 'cart';

function readStoredCart(): CartMap {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const result: CartMap = {};
    for (const [key, val] of Object.entries(parsed)) {
      const id = Number(key);
      if (
        Number.isInteger(id) &&
        id > 0 &&
        typeof val === 'number' &&
        Number.isInteger(val) &&
        val > 0
      ) {
        result[id] = val;
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { itemsById, loaded } = useMenu();
  const [rawCart, setRawCart] = useState<CartMap>(() => readStoredCart());

  // Когда меню загружено, отфильтровываем позиции, которых больше нет в меню
  const cart = useMemo(() => {
    if (!loaded) return rawCart;
    const next: CartMap = {};
    for (const [key, qty] of Object.entries(rawCart)) {
      const id = Number(key);
      if (itemsById.has(id) && qty > 0) {
        next[id] = qty;
      }
    }
    return next;
  }, [rawCart, loaded, itemsById]);

  // Сохраняем только { [itemId]: qty } в localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota or private mode errors.
    }
  }, [cart]);

  const getQty = useCallback((itemId: number) => cart[itemId] ?? 0, [cart]);

  const increment = useCallback((itemId: number) => {
    hapticImpact('light');
    setRawCart((prev) => ({
      ...prev,
      [itemId]: (prev[itemId] ?? 0) + 1,
    }));
  }, []);

  const decrement = useCallback((itemId: number) => {
    setRawCart((prev) => {
      const current = prev[itemId] ?? 0;
      if (current <= 1) {
        if (!(itemId in prev)) return prev;
        const next = { ...prev };
        delete next[itemId];
        return next;
      }
      return { ...prev, [itemId]: current - 1 };
    });
  }, []);

  const removeItem = useCallback((itemId: number) => {
    setRawCart((prev) => {
      if (!(itemId in prev)) return prev;
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
  }, []);

  const clearCart = useCallback(() => {
    setRawCart({});
  }, []);

  const { entries, totalCount, totalPrice, hasUnavailable } = useMemo(() => {
    const list: CartEntry[] = [];
    let count = 0;
    let price = 0;
    let unavailable = false;

    for (const [key, qty] of Object.entries(cart)) {
      const id = Number(key);
      const item = itemsById.get(id);
      if (!item || qty <= 0) continue;
      list.push({ item, qty });
      count += qty;
      price += item.price * qty;
      if (!item.isAvailable) {
        unavailable = true;
      }
    }

    return {
      entries: list,
      totalCount: count,
      totalPrice: price,
      hasUnavailable: unavailable,
    };
  }, [cart, itemsById]);

  const value = useMemo<CartContextValue>(
    () => ({
      cart,
      entries,
      totalCount,
      totalPrice,
      hasUnavailable,
      getQty,
      increment,
      decrement,
      removeItem,
      clearCart,
    }),
    [
      cart,
      entries,
      totalCount,
      totalPrice,
      hasUnavailable,
      getQty,
      increment,
      decrement,
      removeItem,
      clearCart,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
