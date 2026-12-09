import { sql } from '../server/db.js';

export async function GET(): Promise<Response> {
  const [row] = await sql`
    select now() as now, count(*)::int as items
    from menu_items
  `;

  return Response.json(row);
}
