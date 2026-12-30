// Keep Bearer token strictly in memory (never localStorage or sessionStorage)
let inMemoryToken: string | null = null;
let savedAdminToken: string | null = null;

export function setAuthToken(token: string | null) {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export function saveAdminToken(token: string | null) {
  savedAdminToken = token;
}

export function getSavedAdminToken(): string | null {
  return savedAdminToken;
}

export function clearSavedAdminToken() {
  savedAdminToken = null;
}

export async function apiFetch<T = any>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (inMemoryToken) {
    headers['Authorization'] = `Bearer ${inMemoryToken}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}
