import { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { fetchAdminOrders, updateOrderStatus } from '../api';
import { ErrorState, LoadingState } from '../components/StateView';
import { usePolling } from '../hooks/usePolling';
import {
  formatOrderDate,
  getOrderStatusMeta,
  getPaymentTypeLabel,
  isTerminalOrderStatus,
} from '../orders';
import { hapticNotification, showAlert } from '../telegram';
import type { DeliveryType, Me, Order, OrderStatus } from '../types';

type FilterValue = 'active' | OrderStatus | 'all';

const FILTER_CHIPS: Array<{ value: FilterValue; label: string }> = [
  { value: 'active', label: 'Активные' },
  { value: 'new', label: 'Новые' },
  { value: 'accepted', label: 'Принятые' },
  { value: 'cooking', label: 'Готовятся' },
  { value: 'delivering', label: 'В пути' },
  { value: 'done', label: 'Доставленные' },
  { value: 'cancelled', label: 'Отменённые' },
  { value: 'all', label: 'Все' },
];

function getNextStep(
  status: OrderStatus,
  deliveryType: DeliveryType,
): { status: OrderStatus; label: string } | null {
  switch (status) {
    case 'new':
      return { status: 'accepted', label: '→ Принят' };
    case 'accepted':
      return { status: 'cooking', label: '→ Готовится' };
    case 'cooking':
      return {
        status: 'delivering',
        label: deliveryType === 'pickup' ? '→ Готов к выдаче' : '→ В пути',
      };
    case 'delivering':
      return { status: 'done', label: '→ Доставлен' };
    default:
      return null;
  }
}

function AdminOrdersFeed() {
  const [filter, setFilter] = useState<FilterValue>('active');
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const fetcher = useCallback(
    (signal: AbortSignal) => fetchAdminOrders(filter, signal),
    [filter],
  );

  const {
    data: orders,
    loading,
    error,
    setData: setOrders,
    reload,
  } = usePolling(fetcher, { intervalMs: 5000 });

  const handleStatusChange = useCallback(
    async (order: Order, nextStatus: OrderStatus) => {
      if (updatingId !== null) return;
      if (
        nextStatus === 'cancelled' &&
        !window.confirm(`Отменить заказ #${order.id}?`)
      ) {
        return;
      }

      setUpdatingId(order.id);
      try {
        const updated = await updateOrderStatus(order.id, nextStatus);
        setOrders((prev) => {
          if (!prev) return prev;
          const mapped = prev.map((item) =>
            item.id === updated.id ? updated : item,
          );
          if (filter === 'active' && isTerminalOrderStatus(updated.status)) {
            return mapped.filter((item) => item.id !== updated.id);
          }
          if (
            filter !== 'active' &&
            filter !== 'all' &&
            updated.status !== filter
          ) {
            return mapped.filter((item) => item.id !== updated.id);
          }
          return mapped;
        });
        hapticNotification('success');
      } catch (requestError: unknown) {
        hapticNotification('error');
        showAlert(
          requestError instanceof Error
            ? requestError.message
            : 'Не удалось обновить статус',
        );
        reload();
      } finally {
        setUpdatingId(null);
      }
    },
    [updatingId, filter, setOrders, reload],
  );

  return (
    <div className="page">
      <div className="admin-header-row">
        <h2>Панель оператора</h2>
        <Link to="/admin/menu" className="btn-secondary">
          Меню
        </Link>
      </div>

      <div className="filter-chips" role="tablist" aria-label="Фильтр заказов">
        {FILTER_CHIPS.map((chip) => (
          <button
            key={chip.value}
            type="button"
            role="tab"
            aria-selected={filter === chip.value}
            className={`filter-chip ${filter === chip.value ? 'filter-chip-active' : ''}`}
            onClick={() => setFilter(chip.value)}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {loading && !orders ? (
        <LoadingState label="Загружаем заказы…" />
      ) : error && !orders ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !orders || orders.length === 0 ? (
        <div className="state-box">
          <p className="state-hint">Заказов в этом разделе нет</p>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => {
            const statusMeta = getOrderStatusMeta(
              order.status,
              order.deliveryType,
            );
            const paymentLabel = getPaymentTypeLabel(order.paymentType);
            const nextStep = getNextStep(order.status, order.deliveryType);
            const isTerminal = isTerminalOrderStatus(order.status);
            const isBusy = updatingId === order.id;

            return (
              <article key={order.id} className="admin-order-card">
                <div className="order-card-top">
                  <div className="admin-order-title">
                    <span className="order-card-id">Заказ #{order.id}</span>
                    <span className="order-date">
                      {formatOrderDate(order.createdAt)}
                    </span>
                  </div>
                  <span className={`status-badge status-badge-${statusMeta.tone}`}>
                    {statusMeta.label}
                  </span>
                </div>

                <div className="admin-order-customer">
                  <span>{order.customerName}</span>
                  <a href={`tel:${order.phone}`} className="admin-phone-link">
                    {order.phone}
                  </a>
                </div>

                <div className="admin-order-delivery">
                  {order.deliveryType === 'pickup'
                    ? 'Самовывоз'
                    : `Доставка: ${order.address || '—'}`}
                </div>

                {paymentLabel && (
                  <div className="admin-order-delivery">
                    Оплата при получении: {paymentLabel}
                  </div>
                )}

                {order.comment && (
                  <p className="admin-order-comment">
                    Комментарий: {order.comment}
                  </p>
                )}

                <div className="admin-order-items">
                  {order.items.map((item) => (
                    <div key={item.id} className="admin-order-item-row">
                      <span>
                        {item.name} × {item.qty}
                      </span>
                      <span>{item.price * item.qty} руб.</span>
                    </div>
                  ))}
                  <div className="order-total-row">
                    <span>Итого</span>
                    <strong>{order.total} руб.</strong>
                  </div>
                </div>

                {order.notifyError && (
                  <p className="notify-warning" role="alert">
                    Бот не доставил уведомление: {order.notifyError}
                  </p>
                )}

                {!isTerminal && (
                  <div className="admin-order-actions">
                    {nextStep && (
                      <button
                        type="button"
                        className="btn-secondary admin-next-btn"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(order, nextStep.status)}
                      >
                        {isBusy ? 'Сохраняем…' : nextStep.label}
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-danger-sm"
                      disabled={isBusy}
                      onClick={() => handleStatusChange(order, 'cancelled')}
                    >
                      Отменить
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function AdminPage({ me }: { me: Me | null }) {
  if (!me?.isAdmin) {
    return (
      <div className="page">
        <div className="state-box">
          <p className="state-error">Страница не найдена</p>
          <Link to="/" className="btn-secondary">
            На главную
          </Link>
        </div>
      </div>
    );
  }

  return <AdminOrdersFeed />;
}
