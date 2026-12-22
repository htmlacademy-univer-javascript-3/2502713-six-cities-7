import axios, { isAxiosError, type AxiosInstance } from 'axios';
import { StatusCodes } from 'http-status-codes';
import { getToken } from './token';

const API_URL = 'https://14.design.htmlacademy.pro/six-cities';
const REQUEST_TIMEOUT_MS = 10000;
const TOKEN_HEADER = 'X-Token';

export const ApiRoute = {
  Login: '/login',
  Logout: '/logout',
  Offers: '/offers',
  Nearby: '/nearby',
  Comments: '/comments',
  Favorites: '/favorite',
} as const;

export function isUnauthorized(error: unknown) {
  return isAxiosError(error) && error.response?.status === StatusCodes.UNAUTHORIZED;
}

export async function getList<T>(api: AxiosInstance, path: string, signal: AbortSignal, parseItem: (item: T) => T): Promise<T[]> {
  const { data } = await api.get<T[] | null | undefined | ''>(path, { signal });
  if (data === undefined || data === null || data === '') {
    return [];
  }
  if (!Array.isArray(data)) {
    throw new Error('Expected a list in the server response.');
  }
  return data.map(parseItem);
}

export function createAPI() {
  const api = axios.create({
    baseURL: API_URL,
    timeout: REQUEST_TIMEOUT_MS,
  });
  api.interceptors.request.use((config) => {
    const token = getToken();
    if (token) {
      config.headers.set(TOKEN_HEADER, token);
    }
    return config;
  });
  return api;
}
