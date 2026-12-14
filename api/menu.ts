import { authenticate, requireAdmin } from '../server/auth.js';
import { sql } from '../server/db.js';
import { jsonOk, withHttpHandler } from '../server/http.js';

export const GET = withHttpHandler(async (request) => {
  authenticate(request);
  const all = new URL(request.url).searchParams.get('all') === '1';
  if (all) {
    requireAdmin(request);
  }

  let categories;
  let items;

  if (all) {
    categories = await sql`
      select id, name, sort, is_hidden as "isHidden"
      from categories
      order by sort asc, id asc
    `;
    items = await sql`
      select id, category_id as "categoryId", name, description,
             photo_url as "photoUrl", price, is_available as "isAvailable",
             is_hidden as "isHidden", sort
      from menu_items
      order by sort asc, id asc
    `;
  } else {
    categories = await sql`
      select id, name, sort, is_hidden as "isHidden"
      from categories
      where is_hidden = false
      order by sort asc, id asc
    `;
    items = await sql`
      select mi.id, mi.category_id as "categoryId", mi.name,
             mi.description, mi.photo_url as "photoUrl", mi.price,
             mi.is_available as "isAvailable", mi.is_hidden as "isHidden", mi.sort
      from menu_items mi
      join categories c on c.id = mi.category_id
      where mi.is_hidden = false and c.is_hidden = false
      order by mi.sort asc, mi.id asc
    `;
  }

  return jsonOk({ categories, items });
});
