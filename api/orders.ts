import { authenticate, requireAdmin } from '../server/auth.js';
import { sql } from '../server/db.js';
import { HttpError, jsonOk, readJsonObject, withHttpHandler } from '../server/http.js';
import type { PaymentType } from '../src/types.js';

const VALID_PAYMENT_TYPES = new Set<PaymentType>(['cash', 'card', 'qr', 'transfer']);

async function getOrder(orderId: number) {
  const [order] = await sql`
    select id, tg_user_id as "tgUserId", customer_name as "customerName",
           phone, delivery_type as "deliveryType", address,
           payment_type as "paymentType", comment,
           status, total, notify_error as "notifyError",
           created_at as "createdAt", updated_at as "updatedAt"
    from orders
    where id = ${orderId}
  `;
  if (!order) return null;

  const items = await sql`
    select id, item_id as "itemId", name, price, qty
    from order_items
    where order_id = ${orderId}
    order by id asc
  `;
  return { ...order, items };
}

export const GET = withHttpHandler(async (request) => {
  const user = authenticate(request);
  const url = new URL(request.url);
  const scope = url.searchParams.get('scope');
  const status = url.searchParams.get('status');
  const validStatuses = ['new', 'accepted', 'cooking', 'delivering', 'done', 'cancelled'];

  let orders;
  if (scope === 'all') {
    requireAdmin(request);
    if (status && status !== 'active' && !validStatuses.includes(status)) {
      throw new HttpError(400, 'Неверный статус заказа');
    }
    if (status === 'active') {
      orders = await sql`
        select id, tg_user_id as "tgUserId", customer_name as "customerName",
               phone, delivery_type as "deliveryType", address,
               payment_type as "paymentType", comment,
               status, total, notify_error as "notifyError",
               created_at as "createdAt", updated_at as "updatedAt"
        from orders
        where status in ('new', 'accepted', 'cooking', 'delivering')
        order by created_at desc, id desc
      `;
    } else if (status) {
      orders = await sql`
        select id, tg_user_id as "tgUserId", customer_name as "customerName",
               phone, delivery_type as "deliveryType", address,
               payment_type as "paymentType", comment,
               status, total, notify_error as "notifyError",
               created_at as "createdAt", updated_at as "updatedAt"
        from orders
        where status = ${status}
        order by created_at desc, id desc
      `;
    } else {
      orders = await sql`
        select id, tg_user_id as "tgUserId", customer_name as "customerName",
               phone, delivery_type as "deliveryType", address,
               payment_type as "paymentType", comment,
               status, total, notify_error as "notifyError",
               created_at as "createdAt", updated_at as "updatedAt"
        from orders
        order by created_at desc, id desc
      `;
    }
  } else {
    orders = await sql`
      select id, tg_user_id as "tgUserId", customer_name as "customerName",
             phone, delivery_type as "deliveryType", address,
             payment_type as "paymentType", comment,
             status, total, notify_error as "notifyError",
             created_at as "createdAt", updated_at as "updatedAt"
      from orders
      where tg_user_id = ${user.id}
      order by created_at desc, id desc
    `;
  }

  if (orders.length === 0) {
    return jsonOk({ orders: [] });
  }

  const ids = orders.map((order) => Number(order.id));
  const allItems = await sql`
    select id, order_id as "orderId", item_id as "itemId", name, price, qty
    from order_items
    where order_id = any(${ids}::int[])
    order by id asc
  `;

  const itemsByOrderId = new Map<number, Array<{
    id: unknown;
    itemId: unknown;
    name: unknown;
    price: unknown;
    qty: unknown;
  }>>();

  for (const row of allItems) {
    const orderId = Number(row.orderId);
    const list = itemsByOrderId.get(orderId) ?? [];
    list.push({
      id: row.id,
      itemId: row.itemId,
      name: row.name,
      price: row.price,
      qty: row.qty,
    });
    itemsByOrderId.set(orderId, list);
  }

  const withItems = orders.map((order) => ({
    ...order,
    items: itemsByOrderId.get(Number(order.id)) ?? [],
  }));
  return jsonOk({ orders: withItems });
});

export const POST = withHttpHandler(async (request) => {
  const user = authenticate(request);
  const body = await readJsonObject(request);

  if (!Array.isArray(body.items) || body.items.length === 0) {
    throw new HttpError(400, 'Корзина пуста');
  }
  if (body.items.length > 30) {
    throw new HttpError(400, 'Слишком много позиций в заказе (максимум 30)');
  }

  if (typeof body.phone !== 'string') {
    throw new HttpError(400, 'Укажите телефон');
  }
  const phone = body.phone.replace(/[^\d+]/g, '');
  if (!/^\+?\d{10,15}$/.test(phone)) {
    throw new HttpError(400, 'Неверный формат телефона (нужно 10–15 цифр)');
  }

  if (body.deliveryType !== 'pickup' && body.deliveryType !== 'delivery') {
    throw new HttpError(400, 'Неверный способ доставки');
  }
  const deliveryType = body.deliveryType;

  if (body.address !== undefined && body.address !== null && typeof body.address !== 'string') {
    throw new HttpError(400, 'Неверный адрес доставки');
  }
  const rawAddress = typeof body.address === 'string' ? body.address.trim() : '';
  if (deliveryType === 'delivery' && rawAddress.length < 5) {
    throw new HttpError(400, 'Укажите адрес доставки (минимум 5 символов)');
  }
  const address = deliveryType === 'delivery' ? rawAddress : null;

  let paymentType: PaymentType | null = null;
  if (deliveryType === 'delivery') {
    if (
      typeof body.paymentType !== 'string' ||
      !VALID_PAYMENT_TYPES.has(body.paymentType as PaymentType)
    ) {
      throw new HttpError(400, 'Выберите способ оплаты при получении');
    }
    paymentType = body.paymentType as PaymentType;
  } else if (body.paymentType !== undefined && body.paymentType !== null) {
    if (
      typeof body.paymentType !== 'string' ||
      !VALID_PAYMENT_TYPES.has(body.paymentType as PaymentType)
    ) {
      throw new HttpError(400, 'Неверный способ оплаты');
    }
    paymentType = null;
  }

  if (body.comment !== undefined && body.comment !== null && typeof body.comment !== 'string') {
    throw new HttpError(400, 'Неверный комментарий');
  }
  const comment = typeof body.comment === 'string' ? body.comment.trim() : '';
  if (comment.length > 500) {
    throw new HttpError(400, 'Комментарий слишком длинный (максимум 500 символов)');
  }

  const selected = new Map<number, number>();
  for (const value of body.items) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new HttpError(400, 'Неверный состав корзины');
    }
    const item = value as { itemId?: unknown; qty?: unknown };
    if (
      !Number.isSafeInteger(item.itemId) ||
      (item.itemId as number) <= 0 ||
      !Number.isSafeInteger(item.qty) ||
      (item.qty as number) < 1 ||
      (item.qty as number) > 50
    ) {
      throw new HttpError(400, 'Неверный состав корзины');
    }
    const itemId = item.itemId as number;
    const qty = item.qty as number;
    const totalQty = (selected.get(itemId) ?? 0) + qty;
    if (totalQty > 50) {
      throw new HttpError(400, 'Максимум 50 шт. одного блюда в заказе');
    }
    selected.set(itemId, totalQty);
  }

  if (selected.size > 30) {
    throw new HttpError(400, 'Слишком много позиций в заказе (максимум 30)');
  }

  const requestedIds = Array.from(selected.keys());
  const dbItems = await sql`
    select mi.id, mi.name, mi.price, mi.is_hidden as "isHidden",
           mi.is_available as "isAvailable", c.is_hidden as "categoryIsHidden"
    from menu_items mi
    join categories c on c.id = mi.category_id
    where mi.id = any(${requestedIds}::int[])
  `;

  const dbItemsById = new Map<
    number,
    {
      id: number;
      name: string;
      price: number;
      isHidden: boolean;
      isAvailable: boolean;
      categoryIsHidden: boolean;
    }
  >();
  for (const row of dbItems) {
    dbItemsById.set(Number(row.id), {
      id: Number(row.id),
      name: String(row.name),
      price: Number(row.price),
      isHidden: Boolean(row.isHidden),
      isAvailable: Boolean(row.isAvailable),
      categoryIsHidden: Boolean(row.categoryIsHidden),
    });
  }

  const unavailableNames: string[] = [];
  let total = 0;
  const itemIds: number[] = [];
  const itemNames: string[] = [];
  const itemPrices: number[] = [];
  const itemQtys: number[] = [];

  for (const [itemId, qty] of selected) {
    const dbItem = dbItemsById.get(itemId);
    if (!dbItem) {
      throw new HttpError(409, 'Некоторые блюда не найдены в меню');
    }
    if (dbItem.isHidden || !dbItem.isAvailable || dbItem.categoryIsHidden) {
      unavailableNames.push(dbItem.name);
      continue;
    }
    total += dbItem.price * qty;
    if (!Number.isSafeInteger(total) || total > 2_147_483_647) {
      throw new HttpError(400, 'Слишком большая сумма заказа');
    }
    itemIds.push(dbItem.id);
    itemNames.push(dbItem.name);
    itemPrices.push(dbItem.price);
    itemQtys.push(qty);
  }

  if (unavailableNames.length > 0) {
    throw new HttpError(
      409,
      `Закончились или недоступны: ${unavailableNames.join(', ')}`,
    );
  }

  const [order] = await sql`
    with new_order as (
      insert into orders (
        tg_user_id, customer_name, phone, delivery_type, address, payment_type, comment, status, total
      ) values (
        ${user.id}, ${user.firstName}, ${phone},
        ${deliveryType}, ${address}, ${paymentType}, ${comment}, 'new', ${total}
      )
      returning id
    ),
    inserted_items as (
      insert into order_items (order_id, item_id, name, price, qty)
      select new_order.id, v.item_id, v.name, v.price, v.qty
      from new_order
      cross join unnest(
        ${itemIds}::int[],
        ${itemNames}::text[],
        ${itemPrices}::int[],
        ${itemQtys}::int[]
      ) as v(item_id, name, price, qty)
    )
    select id from new_order
  `;

  const created = await getOrder(Number(order.id));
  return jsonOk({ order: created }, 201);
});
