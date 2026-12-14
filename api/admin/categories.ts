import { requireAdmin } from '../../server/auth.js';
import { sql } from '../../server/db.js';
import { HttpError, jsonOk, readJsonObject, withHttpHandler } from '../../server/http.js';

export const POST = withHttpHandler(async (request) => {
  requireAdmin(request);
  const body = await readJsonObject(request);

  if (typeof body.name !== 'string' || !body.name.trim()) {
    throw new HttpError(400, 'Укажите название категории');
  }
  const sort = body.sort === undefined ? 0 : body.sort;
  if (typeof sort !== 'number' || !Number.isInteger(sort)) {
    throw new HttpError(400, 'Неверный порядок сортировки');
  }

  const [category] = await sql`
    insert into categories (name, sort)
    values (${body.name.trim()}, ${sort})
    returning id, name, sort, is_hidden as "isHidden"
  `;
  return jsonOk({ category }, 201);
});
