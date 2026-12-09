import { authHeader } from './telegram';

export async function apiFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);
  const authorization = authHeader();

  if (authorization) {
    headers.set('Authorization', authorization);
  }

  return fetch(input, {
    ...init,
    headers,
  });
}
