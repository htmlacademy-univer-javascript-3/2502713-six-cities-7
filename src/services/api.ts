import axios from 'axios';
import { getToken } from './token';

export function createAPI() {
  const api = axios.create({
    baseURL: 'https://14.design.htmlacademy.pro/six-cities',
    timeout: 5000,
  });
  api.interceptors.request.use((config) => {
    const token = getToken();
    if (token) {
      config.headers.set('X-Token', token);
    }
    return config;
  });
  return api;
}
