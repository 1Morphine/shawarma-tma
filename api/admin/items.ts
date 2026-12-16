import { requireAdmin } from '../../server/auth.js';
import { sql } from '../../server/db.js';
import { HttpError, jsonOk, normalizeHttpsPhotoUrl, readJsonObject, withHttpHandler } from '../../server/http.js';

export const POST = withHttpHandler(async (request) => {
  requireAdmin(request);
  const body = await readJsonObject(request);

  const categoryId = body.categoryId;
  const price = body.price;
  const sort = body.sort === undefined ? 0 : body.sort;
  if (typeof categoryId !== 'number' || !Number.isInteger(categoryId) || categoryId <= 0) {
    throw new HttpError(400, 'Неверная категория');
  }
  if (typeof body.name !== 'string' || !body.name.trim()) {
    throw new HttpError(400, 'Укажите название блюда');
  }
  if (typeof price !== 'number' || !Number.isInteger(price) || price < 0) {
    throw new HttpError(400, 'Неверная цена');
  }
  if (typeof sort !== 'number' || !Number.isInteger(sort)) {
    throw new HttpError(400, 'Неверный порядок сортировки');
  }
  if (body.description !== undefined && typeof body.description !== 'string') {
    throw new HttpError(400, 'Неверное описание блюда');
  }
  const photoUrl = normalizeHttpsPhotoUrl(body.photoUrl);
  if (body.isAvailable !== undefined && typeof body.isAvailable !== 'boolean') {
    throw new HttpError(400, 'Неверное значение наличия');
  }
  if (body.isHidden !== undefined && typeof body.isHidden !== 'boolean') {
    throw new HttpError(400, 'Неверное значение видимости');
  }

  const [category] = await sql`
    select id
    from categories
    where id = ${categoryId}
  `;
  if (!category) {
    throw new HttpError(404, 'Категория не найдена');
  }

  const [item] = await sql`
    insert into menu_items (
      category_id, name, price, description, photo_url,
      is_available, is_hidden, sort
    ) values (
      ${categoryId}, ${body.name.trim()}, ${price},
      ${typeof body.description === 'string' ? body.description.trim() : ''},
      ${photoUrl},
      ${body.isAvailable === undefined ? true : body.isAvailable},
      ${body.isHidden === undefined ? false : body.isHidden},
      ${sort}
    )
    returning id, category_id as "categoryId", name, description,
              photo_url as "photoUrl", price,
              is_available as "isAvailable", is_hidden as "isHidden", sort
  `;
  return jsonOk({ item }, 201);
});
