import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1",
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("vidtube.accessToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshRequest;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config;
    const refreshToken = sessionStorage.getItem("vidtube.refreshToken");
    const isAuthRequest = /\/users\/(login|register|refresh-token)$/.test(request?.url || "");

    if (error.response?.status !== 401 || !request || request._retry || isAuthRequest || !refreshToken) {
      if (error.response?.status === 401 && !isAuthRequest && !refreshToken) {
        window.dispatchEvent(new Event("vidtube:unauthorized"));
      }
      return Promise.reject(error);
    }

    request._retry = true;
    try {
      refreshRequest ??= axios.post(
        `${api.defaults.baseURL}/users/refresh-token`,
        { refreshToken },
        { withCredentials: true },
      );
      const response = await refreshRequest;
      const tokens = response.data?.data || {};
      if (tokens.accessToken) sessionStorage.setItem("vidtube.accessToken", tokens.accessToken);
      if (tokens.refreshToken) sessionStorage.setItem("vidtube.refreshToken", tokens.refreshToken);
      refreshRequest = undefined;
      return api(request);
    } catch (refreshError) {
      refreshRequest = undefined;
      sessionStorage.removeItem("vidtube.accessToken");
      sessionStorage.removeItem("vidtube.refreshToken");
      window.dispatchEvent(new Event("vidtube:unauthorized"));
      return Promise.reject(refreshError);
    }
  },
);

export function getApiError(error) {
  return error.response?.data?.message || error.message || "Something went wrong. Please try again.";
}

export default api;