import { createContext, useContext } from 'react';
import type { Category, MenuItem } from '../types';

export interface MenuContextValue {
  categories: Category[];
  items: MenuItem[];
  itemsById: Map<number, MenuItem>;
  loading: boolean;
  error: string;
  loaded: boolean;
  reload: () => void;
}

export const MenuContext = createContext<MenuContextValue | null>(null);

export function useMenu(): MenuContextValue {
  const ctx = useContext(MenuContext);
  if (!ctx) {
    throw new Error('useMenu must be used within MenuProvider');
  }
  return ctx;
}
