import axios, { InternalAxiosRequestConfig, AxiosResponse, AxiosError } from 'axios';

interface CustomAxiosRequestConfig extends InternalAxiosRequestConfig {
  __authToken?: string | null;
}

const clearSession = () => {
  sessionStorage.removeItem('accessToken');
  sessionStorage.removeItem('cuadreenv_user');
  window.dispatchEvent(new Event('auth:logout'));
};

const resolveApiBaseUrl = (): string => {
  const rawUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim();
  if (!rawUrl) return '/api';
  const cleanUrl = rawUrl.replace(/\/+$/, '');
  if (
    cleanUrl.endsWith('/api') ||
    cleanUrl.endsWith('/v1') ||
    cleanUrl.endsWith('/api/v1')
  ) {
    return cleanUrl;
  }
  // El backend .NET (CuadreEnv-Api / Heroku) expone sus rutas bajo /v1 (ej. /v1/auth/login)
  if (/herokuapp\.com|cuadreenv-api/i.test(cleanUrl)) {
    return `${cleanUrl}/v1`;
  }
  return `${cleanUrl}/api`;
};

export const API_BASE_URL = resolveApiBaseUrl();

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

export const getApiTarget = (): 'local' | 'remote' => {
  if (typeof window === 'undefined') return 'remote';
  const urlParams = new URLSearchParams(window.location.search);
  const qApi = urlParams.get('api')?.toLowerCase();
  if (qApi === 'remote' || qApi === 'prod' || qApi === 'heroku') {
    localStorage.setItem('usm_api_target', 'remote');
    return 'remote';
  }
  if (qApi === 'local') {
    localStorage.setItem('usm_api_target', 'local');
    return 'local';
  }
  return (localStorage.getItem('usm_api_target') as 'local' | 'remote') || 'remote';
};

export const setApiTarget = (target: 'local' | 'remote') => {
  localStorage.setItem('usm_api_target', target);
  window.dispatchEvent(new CustomEvent('usm:target-changed', { detail: { target } }));
};

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const customConfig = config as CustomAxiosRequestConfig;
    const token = sessionStorage.getItem('accessToken');
    customConfig.__authToken = token || null;
    if (token) {
      if (customConfig.headers.set) {
        customConfig.headers.set('Authorization', `Bearer ${token}`);
      } else {
        (customConfig.headers as any).Authorization = `Bearer ${token}`;
      }
    }

    const target = getApiTarget();
    if (customConfig.headers.set) {
      customConfig.headers.set('X-Target-Api', target);
    } else {
      (customConfig.headers as any)['X-Target-Api'] = target;
    }

    return customConfig;
  },
  (error: any) => Promise.reject(error)
);

let isRefreshing = false;
let failedQueue: Array<{ resolve: (token: string) => void; reject: (err: any) => void }> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token as string);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: AxiosError<{ message?: string }>) => {
    const originalRequest = error.config as CustomAxiosRequestConfig & { _retry?: boolean };
    const status = error.response ? error.response.status : null;
    const message = error.response?.data?.message || error.message || 'Error en el servidor';

    if (status === 401 && originalRequest && !originalRequest._retry) {
      const refreshToken = sessionStorage.getItem('refreshToken');
      
      // Si tenemos refresh token, intentamos renovación silenciosa para no perder tareas
      if (refreshToken && !originalRequest.url?.includes('/auth/refresh')) {
        if (isRefreshing) {
          return new Promise((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          })
            .then((token) => {
              if (originalRequest.headers.set) {
                originalRequest.headers.set('Authorization', `Bearer ${token}`);
              } else {
                (originalRequest.headers as any).Authorization = `Bearer ${token}`;
              }
              return api(originalRequest);
            })
            .catch((err) => Promise.reject(err));
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
          const refreshRes = await axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken });
          const refreshPayload = refreshRes.data?.data || refreshRes.data || {};
          const newAccessToken =
            refreshPayload.token ||
            refreshPayload.accessToken ||
            refreshRes.data?.token ||
            refreshRes.data?.accessToken;
          const newRefreshToken =
            refreshPayload.refreshToken || refreshRes.data?.refreshToken;

          if (newAccessToken) {
            sessionStorage.setItem('accessToken', newAccessToken);
            if (newRefreshToken) sessionStorage.setItem('refreshToken', newRefreshToken);

            if (originalRequest.headers.set) {
              originalRequest.headers.set('Authorization', `Bearer ${newAccessToken}`);
            } else {
              (originalRequest.headers as any).Authorization = `Bearer ${newAccessToken}`;
            }

            processQueue(null, newAccessToken);
            return api(originalRequest);
          }
        } catch (refreshErr) {
          processQueue(refreshErr, null);
          clearSession();
          return Promise.reject(new Error('Sesión expirada. Por favor inicie sesión nuevamente.'));
        } finally {
          isRefreshing = false;
        }
      } else {
        clearSession();
      }
    }

    return Promise.reject(new Error(message));
  }
);


export default api;
