const TOKEN_KEY = 'six-cities-token';

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    // Public offers stay available when the browser blocks storage.
    return null;
  }
}

export const saveToken = (token: string) => localStorage.setItem(TOKEN_KEY, token);
export const dropToken = () => localStorage.removeItem(TOKEN_KEY);
