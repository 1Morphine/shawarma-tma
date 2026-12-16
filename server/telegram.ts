import type { DeliveryType, OrderStatus, PaymentType } from '../src/types.js';

const PAYMENT_TYPE_LABELS: Record<PaymentType, string> = {
  cash: 'Наличкой',
  card: 'Картой',
  qr: 'QR-код',
  transfer: 'Переводилкой',
};

export interface NotificationOrderItem {
  name: string;
  price: number;
  qty: number;
}

export interface NotificationOrder {
  id: number;
  status: OrderStatus;
  deliveryType: DeliveryType;
  address: string | null;
  paymentType?: PaymentType | null;
  total: number;
  items: NotificationOrderItem[];
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function getStatusHeader(
  orderId: number,
  status: OrderStatus,
  deliveryType: DeliveryType,
): { title: string; subtitle: string } {
  switch (status) {
    case 'new':
      return {
        title: `🆕 <b>Заказ №${orderId} оформлен</b>`,
        subtitle: 'Мы уже получили ваш заказ и скоро возьмём его в работу.',
      };
    case 'accepted':
      return {
        title: `✅ <b>Заказ №${orderId} принят!</b>`,
        subtitle: 'Оператор подтвердил заказ и передал его на кухню.',
      };
    case 'cooking':
      return {
        title: `👨‍🍳 <b>Заказ №${orderId} готовится</b>`,
        subtitle: 'Собираем свежую шаверму прямо сейчас.',
      };
    case 'delivering':
      return deliveryType === 'pickup'
        ? {
            title: `🛍 <b>Заказ №${orderId} готов к выдаче!</b>`,
            subtitle: 'Можно подходить и забирать на точке самовывоза.',
          }
        : {
            title: `🛵 <b>Заказ №${orderId} в пути!</b>`,
            subtitle: 'Курьер уже выехал с вашим заказом.',
          };
    case 'done':
      return deliveryType === 'pickup'
        ? {
            title: `🎉 <b>Заказ №${orderId} выдан!</b>`,
            subtitle: 'Спасибо за заказ, приятного аппетита!',
          }
        : {
            title: `🎉 <b>Заказ №${orderId} доставлен!</b>`,
            subtitle: 'Спасибо за заказ, приятного аппетита!',
          };
    case 'cancelled':
      return {
        title: `❌ <b>Заказ №${orderId} отменён</b>`,
        subtitle: 'Если нужно что-то изменить, будем рады новому заказу в меню.',
      };
  }
}

export function formatOrderStatusNotification(order: NotificationOrder): string {
  const { title, subtitle } = getStatusHeader(
    order.id,
    order.status,
    order.deliveryType,
  );

  const lines: string[] = [title, subtitle];

  if (order.items.length > 0) {
    lines.push('');
    lines.push('<b>Состав:</b>');
    for (const item of order.items) {
      const sum = item.price * item.qty;
      lines.push(`• ${escapeHtml(item.name)} × ${item.qty} — ${sum} руб.`);
    }
  }

  lines.push('');
  lines.push(`<b>Итого:</b> ${order.total} руб.`);

  if (order.deliveryType === 'pickup') {
    lines.push('<b>Получение:</b> Самовывоз');
  } else if (order.address) {
    lines.push(`<b>Доставка:</b> ${escapeHtml(order.address)}`);
  } else {
    lines.push('<b>Получение:</b> Доставка');
  }

  const paymentLabel = order.paymentType ? PAYMENT_TYPE_LABELS[order.paymentType] : null;
  if (paymentLabel) {
    lines.push(`<b>Оплата при получении:</b> ${paymentLabel}`);
  }

  return lines.join('\n');
}

export async function sendTelegramMessage(
  chatId: number,
  text: string,
): Promise<string | null> {
  const token = process.env.BOT_TOKEN;
  if (!token) {
    return 'BOT_TOKEN не настроен';
  }

  try {
    const response = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: 'HTML',
        }),
        signal: AbortSignal.timeout(5000),
      },
    );

    const data = (await response.json().catch(() => null)) as {
      ok?: unknown;
      description?: unknown;
    } | null;

    if (!response.ok || data?.ok !== true) {
      return typeof data?.description === 'string' && data.description
        ? data.description
        : `HTTP ${response.status}`;
    }

    return null;
  } catch (error: unknown) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      return 'Превышено время ожидания ответа от Telegram';
    }
    return error instanceof Error
      ? error.message
      : 'Не удалось отправить сообщение';
  }
}
