import { useCallback, useRef, useState, type FocusEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { createOrder } from '../api';
import DishImage from '../components/DishImage';
import MainButton from '../components/MainButton';
import { ErrorState, LoadingState } from '../components/StateView';
import { useCart } from '../context/cartStore';
import { useMenu } from '../context/menuStore';
import { PAYMENT_TYPE_OPTIONS } from '../orders';
import {
  ensureWriteAccess,
  hapticNotification,
  inTelegram,
  isTgVersionAtLeast,
  showAlert,
  tg,
} from '../telegram';
import type { DeliveryType, PaymentType } from '../types';

export default function CartPage() {
  const navigate = useNavigate();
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

  const [deliveryType, setDeliveryType] = useState<DeliveryType>('delivery');
  const [paymentType, setPaymentType] = useState<PaymentType>('cash');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [comment, setComment] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const canRequestContact = inTelegram && isTgVersionAtLeast('6.9');

  const handleDeliveryChange = useCallback((nextType: DeliveryType) => {
    setDeliveryType(nextType);
    setFormError('');
    if (nextType === 'pickup') {
      setAddress('');
    }
  }, []);

  const askPhone = useCallback(() => {
    if (!canRequestContact) return;
    try {
      tg.requestContact((shared, res) => {
        if (shared && res?.status === 'sent') {
          setPhone(res.responseUnsafe.contact.phone_number);
          setFormError('');
        }
      });
    } catch {
      // Ignore if requestContact is unsupported in current client.
    }
  }, [canRequestContact]);

  const handleFieldFocus = useCallback(
    (e: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const el = e.currentTarget;
      window.setTimeout(() => {
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }, 150);
    },
    [],
  );

  const validateForm = useCallback((): string | null => {
    if (entries.length === 0) {
      return 'Корзина пуста';
    }
    if (entries.length > 30) {
      return 'Слишком много позиций в заказе (максимум 30)';
    }
    if (hasUnavailable) {
      return 'Удалите недоступные блюда из корзины';
    }
    const normalizedPhone = phone.replace(/[^\d+]/g, '');
    if (!/^\+?\d{10,15}$/.test(normalizedPhone)) {
      return 'Укажите корректный номер телефона (10–15 цифр)';
    }
    if (deliveryType === 'delivery' && address.trim().length < 5) {
      return 'Укажите адрес доставки (минимум 5 символов)';
    }
    if (comment.trim().length > 500) {
      return 'Комментарий не должен превышать 500 символов';
    }
    return null;
  }, [entries.length, hasUnavailable, phone, deliveryType, address, comment]);

  const handleSubmit = useCallback(async () => {
    if (submittingRef.current) return;

    const validationError = validateForm();
    if (validationError) {
      setFormError(validationError);
      hapticNotification('error');
      return;
    }

    setFormError('');
    submittingRef.current = true;
    setSubmitting(true);

    try {
      await ensureWriteAccess();

      const order = await createOrder({
        items: entries.map(({ item, qty }) => ({ itemId: item.id, qty })),
        deliveryType,
        phone: phone.replace(/[^\d+]/g, ''),
        address: deliveryType === 'delivery' ? address.trim() : undefined,
        paymentType: deliveryType === 'delivery' ? paymentType : undefined,
        comment: comment.trim() || undefined,
      });

      clearCart();
      hapticNotification('success');
      navigate(`/orders/${order.id}`, { replace: true });
    } catch (requestError: unknown) {
      hapticNotification('error');
      const message =
        requestError instanceof Error
          ? requestError.message
          : 'Не удалось оформить заказ';
      showAlert(message);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [
    validateForm,
    entries,
    deliveryType,
    paymentType,
    phone,
    address,
    comment,
    clearCart,
    navigate,
  ]);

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
                <span>{item.price} руб. × {qty}</span>
                <strong>{item.price * qty} руб.</strong>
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
                  disabled={!item.isAvailable || qty >= 50}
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

      <div className="cart-summary">
        <span>Итого</span>
        <strong>{totalPrice} руб.</strong>
      </div>

      <form
        className="checkout-form"
        onSubmit={(e) => {
          e.preventDefault();
          void handleSubmit();
        }}
        noValidate
      >
        <div className="delivery-toggle" role="radiogroup" aria-label="Способ получения">
          <button
            type="button"
            role="radio"
            aria-checked={deliveryType === 'delivery'}
            className={`delivery-option ${deliveryType === 'delivery' ? 'delivery-option-active' : ''}`}
            onClick={() => handleDeliveryChange('delivery')}
          >
            Доставка
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={deliveryType === 'pickup'}
            className={`delivery-option ${deliveryType === 'pickup' ? 'delivery-option-active' : ''}`}
            onClick={() => handleDeliveryChange('pickup')}
          >
            Самовывоз
          </button>
        </div>

        <label className="field">
          <span className="field-label">Телефон</span>
          <div className="phone-row">
            <input
              type="tel"
              inputMode="tel"
              className="field-input"
              placeholder="+7 999 123-45-67"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setFormError('');
              }}
              onFocus={handleFieldFocus}
              autoComplete="tel"
            />
            {canRequestContact && (
              <button
                type="button"
                className="btn-tg-contact"
                onClick={askPhone}
              >
                Из Telegram
              </button>
            )}
          </div>
        </label>

        {deliveryType === 'delivery' && (
          <>
            <label className="field">
              <span className="field-label">Адрес доставки</span>
              <input
                type="text"
                className="field-input"
                placeholder="Улица, дом, подъезд, квартира"
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                  setFormError('');
                }}
                onFocus={handleFieldFocus}
                autoComplete="street-address"
              />
            </label>

            <div className="field">
              <span className="field-label">Оплата при получении</span>
              <div
                className="payment-toggle"
                role="radiogroup"
                aria-label="Оплата при получении"
              >
                {PAYMENT_TYPE_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={paymentType === option.value}
                    className={`delivery-option ${paymentType === option.value ? 'delivery-option-active' : ''}`}
                    onClick={() => {
                      setPaymentType(option.value);
                      setFormError('');
                    }}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        <label className="field">
          <span className="field-label">Комментарий</span>
          <textarea
            className="field-input field-textarea"
            placeholder="Пожелания к заказу, код домофона…"
            rows={2}
            maxLength={500}
            value={comment}
            onChange={(e) => {
              setComment(e.target.value);
              setFormError('');
            }}
            onFocus={handleFieldFocus}
          />
        </label>

        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}
      </form>

      <MainButton
        text={`Оформить заказ · ${totalPrice} руб.`}
        disabled={hasUnavailable || totalPrice === 0}
        loading={submitting}
        onClick={() => {
          void handleSubmit();
        }}
      />
    </div>
  );
}
