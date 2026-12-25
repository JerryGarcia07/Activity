const CONFIGURED_API_URL = import.meta.env.VITE_API_URL as string | undefined;
const PRIMARY_API_BASE = CONFIGURED_API_URL || '/api';
const DIRECT_FALLBACK_API_BASE = 'http://localhost:3001/api';

export const AUTH_TOKEN_STORAGE_KEY = 'planifica_auth_token';
export const AUTH_USER_STORAGE_KEY = 'planifica_auth_user';
export const LAST_EMAIL_STORAGE_KEY = 'planifica_last_email';

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

export function getStoredAuthToken(): string | null {
  try {
    return window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredAuthToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignorar errores de almacenamiento restringido
  }
}

async function performFetch(
  url: string,
  options?: RequestInit,
  includeAuth = true
): Promise<Response> {
  const token = includeAuth ? getStoredAuthToken() : null;
  const authHeader: Record<string, string> = token
    ? { Authorization: `Bearer ${token}` }
    : {};

  return fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...authHeader,
      ...(options?.headers || {}),
    },
  });
}

export async function apiRequest<T>(
  path: string,
  options?: RequestInit & { skipAuth?: boolean; suppressUnauthorizedEvent?: boolean }
): Promise<T> {
  const includeAuth = !options?.skipAuth;
  let response: Response;

  try {
    response = await performFetch(
      `${PRIMARY_API_BASE}${path}`,
      options,
      includeAuth
    );
    if (
      !CONFIGURED_API_URL &&
      (response.status === 502 || response.status === 504)
    ) {
      response = await performFetch(
        `${DIRECT_FALLBACK_API_BASE}${path}`,
        options,
        includeAuth
      );
    }
  } catch (networkError) {
    if (!CONFIGURED_API_URL) {
      try {
        response = await performFetch(
          `${DIRECT_FALLBACK_API_BASE}${path}`,
          options,
          includeAuth
        );
      } catch {
        throw new Error(
          'No se pudo conectar con el servidor backend (puerto 3001). Verifica que el backend esté en ejecución.'
        );
      }
    } else {
      throw networkError instanceof Error
        ? networkError
        : new Error('No se pudo conectar con el servidor backend.');
    }
  }

  if (!response.ok) {
    let errorMessage = 'No se pudo completar la operación con el servidor.';
    try {
      const errorData = (await response.json()) as { error?: string };
      if (errorData?.error) {
        errorMessage = errorData.error;
      }
    } catch {
      // Ignorar cuerpo no JSON
    }

    if (
      response.status === 401 &&
      includeAuth &&
      !options?.suppressUnauthorizedEvent
    ) {
      unauthorizedHandler?.();
    }

    throw new Error(errorMessage);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
