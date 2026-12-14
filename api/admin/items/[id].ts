import { requireAdmin } from '../../../server/auth.js';
import { sql } from '../../../server/db.js';
import { HttpError, jsonOk, positiveId, readJsonObject, withHttpHandler } from '../../../server/http.js';

export const PATCH = withHttpHandler(async (request) => {
  requireAdmin(request);
  const id = positiveId(request, 'блюда');

  const body = await readJsonObject(request);

  const categoryId = body.categoryId === undefined ? null : body.categoryId;
  const price = body.price === undefined ? null : body.price;
  const sort = body.sort === undefined ? null : body.sort;
  const name = typeof body.name === 'string' ? body.name.trim() : null;
  const description = typeof body.description === 'string' ? body.description.trim() : null;
  const photoUrl = typeof body.photoUrl === 'string' ? body.photoUrl.trim() || null : null;
  const isAvailable = typeof body.isAvailable === 'boolean' ? body.isAvailable : null;
  const isHidden = typeof body.isHidden === 'boolean' ? body.isHidden : null;

  if (body.categoryId !== undefined &&
      (typeof categoryId !== 'number' || !Number.isInteger(categoryId) || categoryId <= 0)) {
    throw new HttpError(400, 'Неверная категория');
  }
  if (body.name !== undefined && (typeof body.name !== 'string' || !name)) {
    throw new HttpError(400, 'Укажите название блюда');
  }
  if (body.price !== undefined &&
      (typeof price !== 'number' || !Number.isInteger(price) || price < 0)) {
    throw new HttpError(400, 'Неверная цена');
  }
  if (body.sort !== undefined &&
      (typeof sort !== 'number' || !Number.isInteger(sort))) {
    throw new HttpError(400, 'Неверный порядок сортировки');
  }
  if (body.description !== undefined && typeof body.description !== 'string') {
    throw new HttpError(400, 'Неверное описание блюда');
  }
  if (body.photoUrl !== undefined &&
      body.photoUrl !== null && typeof body.photoUrl !== 'string') {
    throw new HttpError(400, 'Неверная ссылка на фото');
  }
  if (body.isAvailable !== undefined && isAvailable === null) {
    throw new HttpError(400, 'Неверное значение наличия');
  }
  if (body.isHidden !== undefined && isHidden === null) {
    throw new HttpError(400, 'Неверное значение видимости');
  }

  if (categoryId !== null) {
    const [category] = await sql`
      select id
      from categories
      where id = ${categoryId}
    `;
    if (!category) {
      throw new HttpError(404, 'Категория не найдена');
    }
  }

  const [item] = await sql`
    update menu_items
    set category_id = coalesce(${categoryId}, category_id),
        name = coalesce(${name}, name),
        price = coalesce(${price}, price),
        description = case
          when ${body.description === undefined} then description
          else ${description}
        end,
        photo_url = case
          when ${body.photoUrl === undefined} then photo_url
          else ${photoUrl}
        end,
        is_available = coalesce(${isAvailable}, is_available),
        is_hidden = coalesce(${isHidden}, is_hidden),
        sort = coalesce(${sort}, sort)
    where id = ${id}
    returning id, category_id as "categoryId", name, description,
              photo_url as "photoUrl", price,
              is_available as "isAvailable", is_hidden as "isHidden", sort
  `;
  if (!item) {
    throw new HttpError(404, 'Блюдо не найдено');
  }
  return jsonOk({ item });
});
