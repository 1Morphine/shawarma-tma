import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router';
import { cancelOrder, fetchOrder } from '../api';
import BackHeader from '../components/BackHeader';
import { ErrorState, LoadingState } from '../components/StateView';
import { useBackButton } from '../components/useBackButton';
import { usePolling } from '../hooks/usePolling';
import {
  formatOrderDate,
  getOrderStatusMeta,
  getPaymentTypeLabel,
  isTerminalOrderStatus,
} from '../orders';
import { hapticNotification, showAlert } from '../telegram';

function OrderDetailContent({ orderId }: { orderId: number }) {
  const [cancelling, setCancelling] = useState(false);

  const fetcher = useCallback(
    (signal: AbortSignal) => fetchOrder(orderId, signal),
    [orderId],
  );

  const {
    data: order,
    loading,
    error,
    setData: setOrder,
    reload,
  } = usePolling(fetcher, {
    intervalMs: (current) =>
      current && !isTerminalOrderStatus(current.status) ? 5000 : null,
  });

  const handleCancel = useCallback(async () => {
    if (!order || order.status !== 'new' || cancelling) return;
    if (!window.confirm('Отменить заказ?')) return;

    setCancelling(true);
    try {
      const updated = await cancelOrder(order.id);
      setOrder(updated);
      hapticNotification('success');
    } catch (requestError: unknown) {
      hapticNotification('error');
      const message =
        requestError instanceof Error
          ? requestError.message
          : 'Не удалось отменить заказ';
      showAlert(message);
      reload();
    } finally {
      setCancelling(false);
    }
  }, [order, cancelling, setOrder, reload]);

  if (loading && !order) {
    return (
      <div className="page">
        <BackHeader title={`Заказ #${orderId}`} />
        <LoadingState label="Загружаем заказ…" />
      </div>
    );
  }

  if (error && !order) {
    return (
      <div className="page">
        <BackHeader title={`Заказ #${orderId}`} />
        <ErrorState message={error} onRetry={reload} />
        <Link to="/orders" className="btn-secondary">
          К списку заказов
        </Link>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="page">
        <BackHeader title={`Заказ #${orderId}`} />
        <div className="state-box">
          <p className="state-hint">Заказ не найден</p>
          <Link to="/orders" className="btn-secondary">
            К списку заказов
          </Link>
        </div>
      </div>
    );
  }

  const statusMeta = getOrderStatusMeta(order.status, order.deliveryType);
  const paymentLabel = getPaymentTypeLabel(order.paymentType);
  const isTerminal = isTerminalOrderStatus(order.status);

  return (
    <div className="page">
      <BackHeader title={`Заказ #${order.id}`} />

      <section className="order-section">
        <div className="order-status-row">
          <span className={`status-badge status-badge-lg status-badge-${statusMeta.tone}`}>
            {statusMeta.label}
          </span>
          <span className="order-date">{formatOrderDate(order.createdAt)}</span>
        </div>
        {!isTerminal && (
          <p className="order-live-hint">Статус обновляется автоматически</p>
        )}
      </section>

      <section className="order-section">
        <h3>Детали заказа</h3>
        <dl className="order-meta-list">
          <div className="order-meta-row">
            <dt>Получение</dt>
            <dd>{order.deliveryType === 'pickup' ? 'Самовывоз' : 'Доставка'}</dd>
          </div>
          {order.deliveryType === 'delivery' && order.address && (
            <div className="order-meta-row">
              <dt>Адрес</dt>
              <dd>{order.address}</dd>
            </div>
          )}
          {paymentLabel && (
            <div className="order-meta-row">
              <dt>Оплата при получении</dt>
              <dd>{paymentLabel}</dd>
            </div>
          )}
          <div className="order-meta-row">
            <dt>Телефон</dt>
            <dd>{order.phone}</dd>
          </div>
          {order.comment && (
            <div className="order-meta-row">
              <dt>Комментарий</dt>
              <dd>{order.comment}</dd>
            </div>
          )}
        </dl>
      </section>

      <section className="order-section">
        <h3>Состав заказа</h3>
        <div className="order-items-list">
          {order.items.map((item) => (
            <div key={item.id} className="order-item-row">
              <div className="order-item-info">
                <span className="order-item-name">{item.name}</span>
                <span className="order-item-sub">
                  {item.qty} × {item.price} руб.
                </span>
              </div>
              <span className="order-item-sum">{item.price * item.qty} руб.</span>
            </div>
          ))}
        </div>
        <div className="order-total-row">
          <span>Итого</span>
          <strong>{order.total} руб.</strong>
        </div>
      </section>

      {order.status === 'new' && (
        <button
          type="button"
          className="btn-danger"
          disabled={cancelling}
          onClick={handleCancel}
        >
          {cancelling ? 'Отменяем…' : 'Отменить заказ'}
        </button>
      )}

      <Link to="/orders" className="btn-outline">
        К списку заказов
      </Link>
    </div>
  );
}

export default function OrderDetailPage() {
  useBackButton();
  const { id } = useParams();
  const orderId = Number(id);

  if (!Number.isSafeInteger(orderId) || orderId <= 0) {
    return (
      <div className="page">
        <BackHeader title="Заказ" />
        <div className="state-box">
          <p className="state-error">Заказ не найден</p>
          <Link to="/orders" className="btn-secondary">
            К списку заказов
          </Link>
        </div>
      </div>
    );
  }

  return <OrderDetailContent key={orderId} orderId={orderId} />;
}
