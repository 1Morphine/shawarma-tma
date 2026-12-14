import { requireAdmin } from '../../../server/auth.js';
import { sql } from '../../../server/db.js';
import { HttpError, jsonOk, positiveId, readJsonObject, withHttpHandler } from '../../../server/http.js';

export const PATCH = withHttpHandler(async (request) => {
  requireAdmin(request);
  const id = positiveId(request, 'категории');

  const body = await readJsonObject(request);

  const name = typeof body.name === 'string' ? body.name.trim() : null;
  if (body.name !== undefined && (typeof body.name !== 'string' || !name)) {
    throw new HttpError(400, 'Укажите название категории');
  }
  const sort = body.sort === undefined ? null : body.sort;
  if (sort !== null && (typeof sort !== 'number' || !Number.isInteger(sort))) {
    throw new HttpError(400, 'Неверный порядок сортировки');
  }
  const isHidden = typeof body.isHidden === 'boolean' ? body.isHidden : null;
  if (body.isHidden !== undefined && isHidden === null) {
    throw new HttpError(400, 'Неверное значение видимости');
  }

  const [category] = await sql`
    update categories
    set name = coalesce(${name}, name),
        sort = coalesce(${sort}, sort),
        is_hidden = coalesce(${isHidden}, is_hidden)
    where id = ${id}
    returning id, name, sort, is_hidden as "isHidden"
  `;
  if (!category) {
    throw new HttpError(404, 'Категория не найдена');
  }
  return jsonOk({ category });
});
