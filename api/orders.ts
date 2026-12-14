import { authenticate, requireAdmin } from '../server/auth.js';
import { sql } from '../server/db.js';
import { HttpError, jsonOk, readJsonObject, withHttpHandler } from '../server/http.js';

async function getOrder(orderId: number) {
  const [order] = await sql`
    select id, tg_user_id as "tgUserId", customer_name as "customerName",
           phone, delivery_type as "deliveryType", address, comment,
           status, total, created_at as "createdAt", updated_at as "updatedAt"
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
               phone, delivery_type as "deliveryType", address, comment,
               status, total, created_at as "createdAt", updated_at as "updatedAt"
        from orders
        where status in ('new', 'accepted', 'cooking', 'delivering')
        order by created_at desc, id desc
      `;
    } else if (status) {
      orders = await sql`
        select id, tg_user_id as "tgUserId", customer_name as "customerName",
               phone, delivery_type as "deliveryType", address, comment,
               status, total, created_at as "createdAt", updated_at as "updatedAt"
        from orders
        where status = ${status}
        order by created_at desc, id desc
      `;
    } else {
      orders = await sql`
        select id, tg_user_id as "tgUserId", customer_name as "customerName",
               phone, delivery_type as "deliveryType", address, comment,
               status, total, created_at as "createdAt", updated_at as "updatedAt"
        from orders
        order by created_at desc, id desc
      `;
    }
  } else {
    orders = await sql`
      select id, tg_user_id as "tgUserId", customer_name as "customerName",
             phone, delivery_type as "deliveryType", address, comment,
             status, total, created_at as "createdAt", updated_at as "updatedAt"
      from orders
      where tg_user_id = ${user.id}
      order by created_at desc, id desc
    `;
  }

  const withItems = await Promise.all(
    orders.map(async (order) => getOrder(Number(order.id))),
  );
  return jsonOk({ orders: withItems });
});

export const POST = withHttpHandler(async (request) => {
  const user = authenticate(request);
  const body = await readJsonObject(request);

  if (!Array.isArray(body.items) || body.items.length === 0) {
    throw new HttpError(400, 'Корзина пуста');
  }
  if (typeof body.phone !== 'string' || !body.phone.trim()) {
    throw new HttpError(400, 'Укажите телефон');
  }
  if (body.deliveryType !== 'pickup' && body.deliveryType !== 'delivery') {
    throw new HttpError(400, 'Неверный способ доставки');
  }
  if (body.address !== undefined && typeof body.address !== 'string') {
    throw new HttpError(400, 'Неверный адрес доставки');
  }
  if (body.comment !== undefined && typeof body.comment !== 'string') {
    throw new HttpError(400, 'Неверный комментарий');
  }
  if (body.deliveryType === 'delivery' &&
      (typeof body.address !== 'string' || !body.address.trim())) {
    throw new HttpError(400, 'Укажите адрес доставки');
  }

  const selected = new Map<number, number>();
  for (const value of body.items) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new HttpError(400, 'Неверный состав корзины');
    }
    const item = value as { itemId?: unknown; qty?: unknown };
    if (!Number.isSafeInteger(item.itemId) || (item.itemId as number) <= 0 ||
        !Number.isSafeInteger(item.qty) || (item.qty as number) <= 0) {
      throw new HttpError(400, 'Неверный состав корзины');
    }
    const itemId = item.itemId as number;
    const qty = item.qty as number;
    const totalQty = (selected.get(itemId) ?? 0) + qty;
    if (!Number.isSafeInteger(totalQty)) {
      throw new HttpError(400, 'Слишком большое количество блюда');
    }
    selected.set(itemId, totalQty);
  }

  let total = 0;
  const pricedItems: Array<{ itemId: number; name: string; price: number; qty: number }> = [];
  for (const [itemId, qty] of selected) {
    const [item] = await sql`
      select mi.id, mi.name, mi.price, mi.is_hidden as "isHidden",
             mi.is_available as "isAvailable", c.is_hidden as "categoryIsHidden"
      from menu_items mi
      join categories c on c.id = mi.category_id
      where mi.id = ${itemId}
    `;
    if (!item) {
      throw new HttpError(404, 'Блюдо не найдено');
    }
    if (item.isHidden || !item.isAvailable || item.categoryIsHidden) {
      throw new HttpError(409, 'Блюдо недоступно');
    }
    total += item.price * qty;
    if (!Number.isSafeInteger(total) || total > 2_147_483_647) {
      throw new HttpError(400, 'Слишком большая сумма заказа');
    }
    pricedItems.push({ itemId, name: item.name, price: item.price, qty });
  }

  const [order] = await sql`
    insert into orders (
      tg_user_id, customer_name, phone, delivery_type, address, comment, status, total
    ) values (
      ${user.id}, ${user.firstName}, ${body.phone.trim()},
      ${body.deliveryType}, ${typeof body.address === 'string' ? body.address.trim() || null : null},
      ${typeof body.comment === 'string' ? body.comment.trim() : ''}, 'new', ${total}
    )
    returning id
  `;

  for (const item of pricedItems) {
    await sql`
      insert into order_items (order_id, item_id, name, price, qty)
      values (${order.id}, ${item.itemId}, ${item.name}, ${item.price}, ${item.qty})
    `;
  }

  const created = await getOrder(order.id);
  return jsonOk({ order: created }, 201);
});
