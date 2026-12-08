import axios from 'axios';

export function createAPI() {
  return axios.create({
    baseURL: 'https://14.design.htmlacademy.pro/six-cities',
    timeout: 5000,
  });
}
