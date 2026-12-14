import { useState } from 'react';
import { Link } from 'react-router';
import DishImage from '../components/DishImage';
import MainButton from '../components/MainButton';
import { ErrorState, LoadingState } from '../components/StateView';
import { useCart } from '../context/cartStore';
import { useMenu } from '../context/menuStore';

export default function CartPage() {
  const { loading, error, loaded, reload } = useMenu();
  const {
    entries,
    totalPrice,
    hasUnavailable,
    increment,
    decrement,
    removeItem,
    clearCart,
  } = useCart();
  const [checkoutNotice, setCheckoutNotice] = useState(false);

  if (loading && !loaded) {
    return <LoadingState label="Загружаем корзину…" />;
  }

  if (error && !loaded) {
    return <ErrorState message={error} onRetry={reload} />;
  }

  if (entries.length === 0) {
    return (
      <div className="page">
        <div className="state-box">
          <h2>Корзина пуста</h2>
          <p className="state-hint">Добавьте блюда из меню</p>
          <Link to="/" className="btn-secondary">
            Перейти в меню
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="cart-header">
        <h2>Корзина</h2>
        <button type="button" className="text-btn" onClick={clearCart}>
          Очистить
        </button>
      </div>

      <div className="cart-list">
        {entries.map(({ item, qty }) => (
          <div
            key={item.id}
            className={`cart-row ${item.isAvailable ? '' : 'dish-card-unavailable'}`.trim()}
          >
            <Link to={`/item/${item.id}`} className="cart-thumb-link">
              <DishImage src={item.photoUrl} alt={item.name} className="cart-thumb" />
            </Link>

            <div className="cart-info">
              <Link to={`/item/${item.id}`} className="cart-item-name">
                {item.name}
              </Link>
              <div className="cart-item-meta">
                <span>{item.price} ₽ × {qty}</span>
                <strong>{item.price * qty} ₽</strong>
              </div>
              {!item.isAvailable && (
                <span className="badge-unavailable">Нет в наличии</span>
              )}
            </div>

            <div className="cart-controls">
              <div className="stepper stepper-sm">
                <button
                  type="button"
                  className="stepper-btn"
                  aria-label={`Уменьшить ${item.name}`}
                  onClick={() => decrement(item.id)}
                >
                  −
                </button>
                <span className="stepper-qty">{qty}</span>
                <button
                  type="button"
                  className="stepper-btn"
                  aria-label={`Увеличить ${item.name}`}
                  disabled={!item.isAvailable}
                  onClick={() => increment(item.id)}
                >
                  +
                </button>
              </div>
              <button
                type="button"
                className="remove-btn"
                aria-label={`Удалить ${item.name}`}
                onClick={() => removeItem(item.id)}
              >
                Удалить
              </button>
            </div>
          </div>
        ))}
      </div>

      {hasUnavailable && (
        <p className="cart-warning" role="alert">
          Некоторые блюда закончились. Удалите их из корзины, чтобы оформить заказ.
        </p>
      )}

      {checkoutNotice && (
        <p className="cart-notice" role="status">
          Оформление заказа будет подключено на следующем этапе.
        </p>
      )}

      <div className="cart-summary">
        <span>Итого</span>
        <strong>{totalPrice} ₽</strong>
      </div>

      <MainButton
        text={`Оформить заказ · ${totalPrice} ₽`}
        disabled={hasUnavailable || totalPrice === 0}
        onClick={() => setCheckoutNotice(true)}
      />
    </div>
  );
}
