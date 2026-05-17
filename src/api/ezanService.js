import { createApi } from './client';

function sortByName(list, key) {
  return [...list].sort((a, b) => a[key].localeCompare(b[key], 'tr'));
}

export async function fetchCountries(apiBase) {
  const api = createApi(apiBase);
  const { data } = await api.get('/ulkeler');
  return sortByName(data, 'UlkeAdi');
}

export async function fetchCities(apiBase, ulkeId) {
  const api = createApi(apiBase);
  const { data } = await api.get(`/sehirler/${ulkeId}`);
  return sortByName(data, 'SehirAdi');
}

export async function fetchDistricts(apiBase, sehirId) {
  const api = createApi(apiBase);
  const { data } = await api.get(`/ilceler/${sehirId}`);
  return sortByName(data, 'IlceAdi');
}

export async function fetchTimes(apiBase, ilceId) {
  const api = createApi(apiBase);
  const { data } = await api.get(`/vakitler/${ilceId}`);
  return data;
}
