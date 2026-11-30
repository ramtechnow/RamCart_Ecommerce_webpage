// Secure in-memory JWT cache (never stored in localStorage or sessionStorage)
// Works alongside HttpOnly cookies (`ramcart_token`) via `credentials: "include"`

let memoryToken: string | null = null;

export const setMemoryToken = (token: string | null) => {
  memoryToken = token;
  // Ensure legacy localStorage token is removed so DevTools inspect never exposes JWT/IDs
  try {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("auth-token");
    }
  } catch {
    // ignore storage errors
  }
};

export const getMemoryToken = (): string | null => {
  return memoryToken;
};

export const clearMemoryToken = () => {
  memoryToken = null;
  try {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("auth-token");
    }
  } catch {
    // ignore
  }
};

export const getAuthHeaders = (extra: Record<string, string> = {}): Record<string, string> => {
  const headers: Record<string, string> = { ...extra };
  if (memoryToken) {
    headers["auth-token"] = memoryToken;
  }
  return headers;
};

export const authFetch = (input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> => {
  const existingHeaders = (init.headers || {}) as Record<string, string>;
  return fetch(input, {
    ...init,
    credentials: "include",
    headers: getAuthHeaders(existingHeaders),
  });
};
