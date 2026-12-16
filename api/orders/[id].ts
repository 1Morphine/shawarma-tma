import { authenticate } from '../../server/auth.js';
import { sql } from '../../server/db.js';
import { HttpError, jsonOk, positiveId, readJsonObject, withHttpHandler } from '../../server/http.js';
import { formatOrderStatusNotification, sendTelegramMessage } from '../../server/telegram.js';
import type { DeliveryType, OrderStatus, PaymentType } from '../../src/types.js';

async function getOrder(orderIdValue: number) {
  const [order] = await sql`
    select id, tg_user_id as "tgUserId", customer_name as "customerName",
           phone, delivery_type as "deliveryType", address,
           payment_type as "paymentType", comment,
           status, total, notify_error as "notifyError",
           created_at as "createdAt", updated_at as "updatedAt"
    from orders
    where id = ${orderIdValue}
  `;
  if (!order) return null;
  const items = await sql`
    select id, item_id as "itemId", name, price, qty
    from order_items
    where order_id = ${orderIdValue}
    order by id asc
  `;
  return { ...order, items };
}

export const GET = withHttpHandler(async (request) => {
  const user = authenticate(request);
  const id = positiveId(request, 'заказа');
  const [order] = await sql`
    select id
    from orders
    where id = ${id}
      and (${user.isAdmin} or tg_user_id = ${user.id})
  `;
  if (!order) {
    throw new HttpError(404, 'Заказ не найден');
  }
  return jsonOk({ order: await getOrder(id) });
});

export const PATCH = withHttpHandler(async (request) => {
  const user = authenticate(request);
  const id = positiveId(request, 'заказа');
  const body = await readJsonObject(request);

  const status = typeof body.status === 'string' ? body.status : '';
  const allowed: OrderStatus[] = ['new', 'accepted', 'cooking', 'delivering', 'done', 'cancelled'];
  if (!allowed.includes(status as OrderStatus)) {
    throw new HttpError(400, 'Неверный статус заказа');
  }
  const nextStatus = status as OrderStatus;

  const [existing] = await sql`
    select id, tg_user_id as "tgUserId", status,
           delivery_type as "deliveryType", address,
           payment_type as "paymentType", total
    from orders
    where id = ${id}
  `;
  if (!existing) {
    throw new HttpError(404, 'Заказ не найден');
  }

  if (user.isAdmin) {
    if (existing.status === 'done' || existing.status === 'cancelled') {
      throw new HttpError(409, 'Закрытый заказ нельзя изменить');
    }
  } else {
    if (Number(existing.tgUserId) !== user.id) {
      throw new HttpError(404, 'Заказ не найден');
    }
    if (nextStatus !== 'cancelled' || existing.status !== 'new') {
      throw new HttpError(403, 'Заказ нельзя изменить');
    }
  }

  const [updated] = user.isAdmin
    ? await sql`
        update orders
        set status = ${nextStatus}, updated_at = now()
        where id = ${id} and status not in ('done', 'cancelled')
        returning id
      `
    : await sql`
        update orders
        set status = ${nextStatus}, updated_at = now()
        where id = ${id} and tg_user_id = ${user.id} and status = 'new'
        returning id
      `;
  if (!updated) {
    throw new HttpError(409, 'Статус заказа уже изменился');
  }

  if (user.isAdmin) {
    const items = await sql`
      select name, price, qty
      from order_items
      where order_id = ${id}
      order by id asc
    `;
    const notifyError = await sendTelegramMessage(
      Number(existing.tgUserId),
      formatOrderStatusNotification({
        id,
        status: nextStatus,
        deliveryType: existing.deliveryType as DeliveryType,
        address: (existing.address as string | null) ?? null,
        paymentType: (existing.paymentType as PaymentType | null) ?? null,
        total: Number(existing.total),
        items: items.map((item) => ({
          name: String(item.name),
          price: Number(item.price),
          qty: Number(item.qty),
        })),
      }),
    );
    await sql`
      update orders
      set notify_error = ${notifyError}
      where id = ${id}
    `;
  }

  return jsonOk({ order: await getOrder(id) });
});
