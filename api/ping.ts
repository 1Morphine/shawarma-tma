import { authenticate } from '../server/auth.js';
import { sql } from '../server/db.js';
import { jsonOk, withHttpHandler } from '../server/http.js';

export const GET = withHttpHandler(async (request) => {
  authenticate(request);
  const [row] = await sql`
    select now() as now, count(*)::int as items
    from menu_items
  `;

  return jsonOk(row);
});
