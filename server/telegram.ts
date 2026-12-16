import type { DeliveryType, OrderStatus } from '../src/types.js';

const STATUS_TEXT: Record<OrderStatus, string> = {
  new: 'новый',
  accepted: 'принят',
  cooking: 'готовится',
  delivering: 'в пути',
  done: 'доставлен',
  cancelled: 'отменён',
};

export function formatOrderStatusNotification(
  orderId: number,
  status: OrderStatus,
  deliveryType: DeliveryType,
): string {
  const label =
    status === 'delivering' && deliveryType === 'pickup'
      ? 'готов к выдаче'
      : STATUS_TEXT[status];
  return `Заказ №${orderId}: ${label}`;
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
        body: JSON.stringify({ chat_id: chatId, text }),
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
    return error instanceof Error ? error.message : 'Не удалось отправить сообщение';
  }
}
