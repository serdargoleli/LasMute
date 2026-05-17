import axios from 'axios';

export function createApi(baseURL) {
  return axios.create({
    baseURL,
    timeout: 15000
  });
}
