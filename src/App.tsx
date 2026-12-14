import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, NavLink, Route, Routes, useLocation } from 'react-router';
import { fetchMe } from './api';
import { ErrorState, LoadingState } from './components/StateView';
import { CartProvider } from './context/CartContext';
import { useCart } from './context/cartStore';
import { MenuProvider } from './context/MenuContext';
import AdminMenuPage from './pages/AdminMenuPage';
import AdminPage from './pages/AdminPage';
import CartPage from './pages/CartPage';
import ItemPage from './pages/ItemPage';
import MenuPage from './pages/MenuPage';
import OrderDetailPage from './pages/OrderDetailPage';
import OrdersPage from './pages/OrdersPage';
import type { Me } from './types';

const MAIN_TABS = new Set(['/', '/cart', '/orders', '/admin']);

function AppShell({ me }: { me: Me }) {
  const { pathname } = useLocation();
  const { totalCount } = useCart();
  const showTabs = MAIN_TABS.has(pathname);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-brand">
          <h1 className="app-title">Шаверма</h1>
        </div>

        {showTabs && (
          <nav className="top-nav" aria-label="Разделы">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `nav-tab ${isActive ? 'nav-tab-active' : ''}`}
            >
              Меню
            </NavLink>
            <NavLink
              to="/cart"
              className={({ isActive }) => `nav-tab ${isActive ? 'nav-tab-active' : ''}`}
            >
              Корзина{totalCount > 0 ? ` (${totalCount})` : ''}
            </NavLink>
            <NavLink
              to="/orders"
              className={({ isActive }) => `nav-tab ${isActive ? 'nav-tab-active' : ''}`}
            >
              Заказы
            </NavLink>
            {me.isAdmin && (
              <NavLink
                to="/admin"
                className={({ isActive }) => `nav-tab ${isActive ? 'nav-tab-active' : ''}`}
              >
                Оператор
              </NavLink>
            )}
          </nav>
        )}
      </header>

      <main className="app-main">
        <Routes>
          <Route path="/" element={<MenuPage />} />
          <Route path="/item/:id" element={<ItemPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders/:id" element={<OrderDetailPage />} />
          <Route path="/admin" element={<AdminPage me={me} />} />
          <Route path="/admin/menu" element={<AdminMenuPage me={me} />} />
          <Route path="*" element={<MenuPage />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const retryLoadMe = useCallback(() => {
    setLoading(true);
    setError('');
    setReloadTick((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;
    fetchMe()
      .then((user) => {
        if (!active) return;
        setMe(user);
        setError('');
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setError(
          requestError instanceof Error
            ? requestError.message
            : 'Не удалось получить авторизацию',
        );
        setMe(null);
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

  if (loading) {
    return (
      <div className="app-shell">
        <header className="app-header">
          <h1 className="app-title">Шаверма</h1>
        </header>
        <main className="app-main">
          <LoadingState label="Загрузка…" />
        </main>
      </div>
    );
  }

  if (error || !me) {
    return (
      <div className="app-shell">
        <header className="app-header">
          <h1 className="app-title">Шаверма</h1>
        </header>
        <main className="app-main">
          <ErrorState
            message={error || 'Не удалось получить авторизацию'}
            onRetry={retryLoadMe}
          />
        </main>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <MenuProvider>
        <CartProvider>
          <AppShell me={me} />
        </CartProvider>
      </MenuProvider>
    </BrowserRouter>
  );
}
