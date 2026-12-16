import type { DeliveryType, OrderStatus } from './types';

export interface OrderStatusMeta {
  label: string;
  tone: OrderStatus;
}

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'Новый',
  accepted: 'Принят',
  cooking: 'Готовится',
  delivering: 'В пути',
  done: 'Доставлен',
  cancelled: 'Отменён',
};

export function getOrderStatusMeta(
  status: OrderStatus,
  deliveryType?: DeliveryType,
): OrderStatusMeta {
  if (status === 'delivering' && deliveryType === 'pickup') {
    return { label: 'Готов к выдаче', tone: 'delivering' };
  }
  return {
    label: ORDER_STATUS_LABELS[status] ?? status,
    tone: status,
  };
}

export function isTerminalOrderStatus(status: OrderStatus): boolean {
  return status === 'done' || status === 'cancelled';
}

export function formatOrderDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
