import { Link } from 'react-router';
import { fetchOrders } from '../api';
import { ErrorState, LoadingState } from '../components/StateView';
import { usePolling } from '../hooks/usePolling';
import {
  formatOrderDate,
  getOrderStatusMeta,
  getPaymentTypeLabel,
  isTerminalOrderStatus,
} from '../orders';

export default function OrdersPage() {
  const {
    data: orders,
    loading,
    error,
    reload,
  } = usePolling(fetchOrders, {
    intervalMs: (list) =>
      list && list.some((order) => !isTerminalOrderStatus(order.status))
        ? 5000
        : null,
  });

  if (loading && !orders) {
    return (
      <div className="page">
        <h2>Мои заказы</h2>
        <LoadingState label="Загружаем заказы…" />
      </div>
    );
  }

  if (error && !orders) {
    return (
      <div className="page">
        <h2>Мои заказы</h2>
        <ErrorState message={error} onRetry={reload} />
      </div>
    );
  }

  if (!orders || orders.length === 0) {
    return (
      <div className="page">
        <h2>Мои заказы</h2>
        <div className="state-box">
          <p className="state-hint">Заказов пока нет</p>
          <Link to="/" className="btn-secondary">
            Перейти в меню
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <h2>Мои заказы</h2>
      <div className="orders-list">
        {orders.map((order) => {
          const statusMeta = getOrderStatusMeta(order.status, order.deliveryType);
          const paymentLabel = getPaymentTypeLabel(order.paymentType);
          const summary = order.items
            .map((item) => `${item.name} × ${item.qty}`)
            .join(', ');

          return (
            <Link
              key={order.id}
              to={`/orders/${order.id}`}
              className="order-card"
            >
              <div className="order-card-top">
                <span className="order-card-id">Заказ #{order.id}</span>
                <span className={`status-badge status-badge-${statusMeta.tone}`}>
                  {statusMeta.label}
                </span>
              </div>

              <div className="order-card-meta">
                <span>{formatOrderDate(order.createdAt)}</span>
                <span>•</span>
                <span>
                  {order.deliveryType === 'pickup' ? 'Самовывоз' : 'Доставка'}
                </span>
                {paymentLabel && (
                  <>
                    <span>•</span>
                    <span>{paymentLabel}</span>
                  </>
                )}
              </div>

              {summary && <p className="order-card-items">{summary}</p>}

              <div className="order-card-bottom">
                <span className="order-card-total">{order.total} руб.</span>
                <span className="order-card-more">Подробнее →</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
