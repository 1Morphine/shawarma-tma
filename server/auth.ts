import { parse, validate } from '@tma.js/init-data-node';
import { HttpError } from './http.js';

export type AuthUser = {
  id: number;
  firstName: string;
  isAdmin: boolean;
};

export function mockAuthAllowed(request: Request): boolean {
  const vercelEnv = process.env.VERCEL_ENV ?? 'development';
  if (vercelEnv !== 'development' || process.env.ALLOW_MOCK_AUTH !== '1') {
    return false;
  }

  try {
    const host = new URL(request.url).hostname;
    return host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '::1';
  } catch {
    return false;
  }
}

export function authenticate(request: Request): AuthUser {
  const authorization = request.headers.get('Authorization');
  if (!authorization) {
    throw new HttpError(401, 'Нет авторизации');
  }

  const match = authorization.match(/^(\S+)\s+(.+)$/);
  if (!match) {
    throw new HttpError(401, 'Нет авторизации');
  }

  const [, scheme, credentials] = match;

  if (scheme === 'mock') {
    if (!mockAuthAllowed(request)) {
      throw new HttpError(401, 'Мок-авторизация недоступна');
    }

    try {
      const payload = JSON.parse(decodeURIComponent(credentials)) as {
        id?: unknown;
        first_name?: unknown;
      };
      const id = Number(payload.id);
      const firstName = typeof payload.first_name === 'string'
        ? payload.first_name
        : 'Клиент';

      if (!Number.isSafeInteger(id) || id <= 0) {
        throw new HttpError(401, 'Некорректные данные авторизации');
      }

      return { id, firstName, isAdmin: isAdminId(id) };
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }
      throw new HttpError(401, 'Некорректные данные авторизации');
    }
  }

  if (scheme === 'tma') {
    const token = process.env.BOT_TOKEN;
    if (!token) {
      throw new Error('BOT_TOKEN is not configured');
    }

    try {
      validate(credentials, token, { expiresIn: 86400 });
      const data = parse(credentials);
      if (!data.user) {
        throw new Error('Telegram user is missing');
      }

      return {
        id: data.user.id,
        firstName: data.user.first_name,
        isAdmin: isAdminId(data.user.id),
      };
    } catch {
      throw new HttpError(401, 'Недействительные данные Telegram');
    }
  }

  throw new HttpError(401, 'Нет авторизации');
}

export function requireAdmin(request: Request): AuthUser {
  const user = authenticate(request);
  if (!user.isAdmin) {
    throw new HttpError(403, 'Недостаточно прав');
  }
  return user;
}

export function isAdminId(id: number): boolean {
  return (process.env.ADMIN_IDS ?? '')
    .split(',')
    .map((value) => Number(value.trim()))
    .filter((value) => Number.isSafeInteger(value) && value > 0)
    .includes(id);
}
