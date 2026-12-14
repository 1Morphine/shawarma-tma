import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { fetchMenu } from '../api';
import type { Category, MenuItem } from '../types';
import { MenuContext, type MenuContextValue } from './menuStore';

export function MenuProvider({ children }: { children: ReactNode }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const reload = useCallback(() => {
    setLoading(true);
    setError('');
    setReloadTick((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;
    fetchMenu(false)
      .then((data) => {
        if (!active) return;
        setCategories(data.categories);
        setItems(data.items);
        setError('');
        setLoaded(true);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Не удалось загрузить меню');
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [reloadTick]);

  const itemsById = useMemo(() => {
    const map = new Map<number, MenuItem>();
    for (const item of items) {
      map.set(item.id, item);
    }
    return map;
  }, [items]);

  const value = useMemo<MenuContextValue>(
    () => ({
      categories,
      items,
      itemsById,
      loading,
      error,
      loaded,
      reload,
    }),
    [categories, items, itemsById, loading, error, loaded, reload],
  );

  return <MenuContext.Provider value={value}>{children}</MenuContext.Provider>;
}
