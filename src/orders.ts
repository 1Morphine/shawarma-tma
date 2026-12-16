import type { DeliveryType, OrderStatus, PaymentType } from './types';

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

export const PAYMENT_TYPE_OPTIONS: Array<{ value: PaymentType; label: string }> = [
  { value: 'cash', label: 'Наличкой' },
  { value: 'card', label: 'Картой' },
  { value: 'qr', label: 'QR-код' },
  { value: 'transfer', label: 'Переводилкой' },
];

const PAYMENT_TYPE_LABELS: Record<PaymentType, string> = {
  cash: 'Наличкой',
  card: 'Картой',
  qr: 'QR-код',
  transfer: 'Переводилкой',
};

export function getPaymentTypeLabel(
  paymentType: PaymentType | null | undefined,
): string | null {
  if (!paymentType) return null;
  return PAYMENT_TYPE_LABELS[paymentType] ?? null;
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
