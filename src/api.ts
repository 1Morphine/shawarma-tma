import { authHeader } from './telegram';
import type {
  Category,
  CreateOrderPayload,
  Me,
  MenuItem,
  MenuResponse,
  Order,
  OrderStatus,
} from './types';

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

export async function fetchOrders(signal?: AbortSignal): Promise<Order[]> {
  const response = await apiFetch('/api/orders', { signal });
  const body = (await response.json()) as { orders: Order[] };
  return body.orders;
}

export async function fetchOrder(id: number, signal?: AbortSignal): Promise<Order> {
  const response = await apiFetch(`/api/orders/${id}`, { signal });
  const body = (await response.json()) as { order: Order };
  return body.order;
}

export async function cancelOrder(id: number): Promise<Order> {
  const response = await apiFetch(`/api/orders/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'cancelled' }),
  });
  const body = (await response.json()) as { order: Order };
  return body.order;
}

export async function fetchAdminOrders(
  status: string,
  signal?: AbortSignal,
): Promise<Order[]> {
  const params = new URLSearchParams({ scope: 'all' });
  if (status && status !== 'all') {
    params.set('status', status);
  }
  const response = await apiFetch(`/api/orders?${params.toString()}`, { signal });
  const body = (await response.json()) as { orders: Order[] };
  return body.orders;
}

export async function updateOrderStatus(
  id: number,
  status: OrderStatus,
): Promise<Order> {
  const response = await apiFetch(`/api/orders/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
  const body = (await response.json()) as { order: Order };
  return body.order;
}

export async function createCategory(payload: {
  name: string;
  sort?: number;
}): Promise<Category> {
  const response = await apiFetch('/api/admin/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  const body = (await response.json()) as { category: Category };
  return body.category;
}

export async function updateCategory(
  id: number,
  payload: { name?: string; sort?: number; isHidden?: boolean },
): Promise<Category> {
  const response = await apiFetch(`/api/admin/categories/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  const body = (await response.json()) as { category: Category };
  return body.category;
}

export async function createMenuItem(payload: {
  categoryId: number;
  name: string;
  description?: string;
  photoUrl?: string | null;
  price: number;
  isAvailable?: boolean;
  isHidden?: boolean;
  sort?: number;
}): Promise<MenuItem> {
  const response = await apiFetch('/api/admin/items', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  const body = (await response.json()) as { item: MenuItem };
  return body.item;
}

export async function updateMenuItem(
  id: number,
  payload: Partial<{
    categoryId: number;
    name: string;
    description: string;
    photoUrl: string | null;
    price: number;
    isAvailable: boolean;
    isHidden: boolean;
    sort: number;
  }>,
): Promise<MenuItem> {
  const response = await apiFetch(`/api/admin/items/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  const body = (await response.json()) as { item: MenuItem };
  return body.item;
}
