import { authHeader } from './telegram';
import type { CreateOrderPayload, Me, MenuResponse, Order } from './types';

export async function apiFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);
  const authorization = authHeader();

  headers.set('Content-Type', 'application/json');

  if (authorization) {
    headers.set('Authorization', authorization);
  } else {
    headers.delete('Authorization');
  }

  const response = await fetch(input, {
    ...init,
    headers,
  });

  if (!response.ok) {
    let error = 'Ошибка запроса';
    try {
      const body = await response.clone().json() as { error?: unknown };
      if (typeof body.error === 'string') {
        error = body.error;
      }
    } catch {
      // Keep the generic message when the response is not JSON.
    }

    throw new ApiError(response.status, error);
  }

  return response;
}

export class ApiError extends Error {
  readonly status: number;
  readonly error: string;

  constructor(status: number, error: string) {
    super(error);
    this.status = status;
    this.error = error;
  }
}

export async function fetchMe(): Promise<Me> {
  const response = await apiFetch('/api/me');
  const body = (await response.json()) as { user: Me };
  return body.user;
}

export async function fetchMenu(all = false): Promise<MenuResponse> {
  const url = all ? '/api/menu?all=1' : '/api/menu';
  const response = await apiFetch(url);
  return (await response.json()) as MenuResponse;
}

export async function createOrder(payload: CreateOrderPayload): Promise<Order> {
  const response = await apiFetch('/api/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  const body = (await response.json()) as { order: Order };
  return body.order;
}
