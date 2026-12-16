export class HttpError extends Error {
  readonly status: 400 | 401 | 403 | 404 | 409;

  constructor(status: HttpError['status'], message: string) {
    super(message);
    this.status = status;
  }
}

export function jsonOk(body: unknown, status = 200): Response {
  return Response.json(body, { status });
}

export function positiveId(request: Request, label: string): number {
  const url = new URL(request.url);
  const rawId = url.searchParams.get('id') ?? url.pathname.split('/').pop() ?? '';

  if (!/^\d+$/.test(rawId)) {
    throw new HttpError(400, `Неверный номер: ${label}`);
  }

  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new HttpError(400, `Неверный номер: ${label}`);
  }
  return id;
}

export async function readJsonObject(
  request: Request,
): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new HttpError(400, 'Неверные данные');
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Неверные данные');
  }
  return body as Record<string, unknown>;
}

export function normalizeHttpsPhotoUrl(value: unknown): string | null {
  if (value === undefined || value === null) {
    return null;
  }
  if (typeof value !== 'string') {
    throw new HttpError(400, 'Неверная ссылка на фото');
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new HttpError(400, 'Неверная ссылка на фото');
  }

  if (parsed.protocol !== 'https:') {
    throw new HttpError(400, 'Ссылка на фото должна начинаться с https://');
  }
  return trimmed;
}

export function withHttpHandler(
  handler: (request: Request) => Promise<Response>,
): (request: Request) => Promise<Response> {
  return async (request) => {
    try {
      return await handler(request);
    } catch (error) {
      if (error instanceof HttpError) {
        return Response.json({ error: error.message }, { status: error.status });
      }

      console.error(error);
      return Response.json(
        { error: 'Что-то пошло не так' },
        { status: 500 },
      );
    }
  };
}
