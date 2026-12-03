import { toast } from 'react-toastify';
import { logger } from '../utils/logger';
import { CACHE_TTL_MS } from '../utils/constants';
import {
  extractErrorMessage,
  parseResponseBody,
  parseSuccessResponse
} from './api-response';

const localSession = window.localSteamApi;
const API_URL = localSession ? `${localSession.baseUrl}/api` : import.meta.env.VITE_API_URL || 'http://127.0.0.1:8888/api';

interface CacheEntry {
  data: unknown;
  timestamp: number;
}

const responseCache = new Map<string, CacheEntry>();
const MAX_CACHE_ENTRIES = 128;

type HttpMethod = 'DELETE' | 'GET' | 'POST' | 'PUT';

interface RequestOptions {
  data?: unknown;
  method: HttpMethod;
  signal?: AbortSignal;
  cache?: boolean;
  quiet?: boolean;
}

/**
 * Raised for non-2xx responses. Distinguished from network failures so an HTTP
 * 4xx/5xx is never silently replaced with stale cached data.
 */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function readCache<T>(cacheKey: string): T | undefined {
  const cached = responseCache.get(cacheKey);
  if (!cached) return undefined;

  if (Date.now() - cached.timestamp >= CACHE_TTL_MS) {
    responseCache.delete(cacheKey);
    return undefined;
  }

  return cached.data as T;
}

/**
 * Drop cached GET responses whose endpoint shares the mutated resource prefix,
 * so the next read reflects the write that just succeeded.
 */
function invalidateCache(endpoint: string) {
  const segments = endpoint.split('?')[0].split('/').filter(Boolean);
  if (segments.length === 0) return;

  // e.g. user/123/game/456/add-not-shown -> user/123/game/456
  const resourcePrefix = segments.slice(0, Math.max(segments.length - 1, 1)).join('/');

  invalidateCachedPaths(path => path === resourcePrefix || path.startsWith(`${resourcePrefix}/`));
}

function invalidateCachedPaths(matches: (path: string) => boolean) {
  for (const key of responseCache.keys()) {
    if (matches(key.slice('GET:'.length).split('?')[0])) responseCache.delete(key);
  }
}

function storeCache(key: string, data: unknown) {
  responseCache.delete(key);
  responseCache.set(key, { data, timestamp: Date.now() });
  if (responseCache.size > MAX_CACHE_ENTRIES) {
    const oldest = responseCache.keys().next().value;
    if (oldest !== undefined) responseCache.delete(oldest);
  }
}

async function request<T> (endpoint: string, options: RequestOptions): Promise<T> {
  const { data, method, signal, cache = true } = options;
  const cacheKey = `${method}:${endpoint}`;

  try {
    const response = await fetch(`${API_URL}/${endpoint}`, {
      method,
      signal,
      headers: {
        'Content-Type': 'application/json',
        ...(localSession && { Authorization: `Bearer ${localSession.token}` })
      },
      redirect: localSession ? 'error' : 'follow',
      body: data === undefined ? undefined : JSON.stringify(data)
    });

    if (!response.ok) {
      const body = await parseResponseBody(response);
      signal?.throwIfAborted();
      const message = extractErrorMessage(body, response);
      logger.error(`API request failed: ${response.status} ${response.statusText}`, body);
      // Surface the server error once and let it propagate untouched; falling
      // back to cache here would mask a real failure as stale-but-valid data.
      if (!options.quiet) toast.error(message);
      throw new ApiError(message, response.status);
    }

    const result = await parseSuccessResponse<T>(response);
    signal?.throwIfAborted();

    if (method === 'GET' && cache) {
      storeCache(cacheKey, result);
    } else if (method !== 'GET') {
      invalidateCache(endpoint);
    }

    return result;
  } catch (error) {
    if (signal?.aborted || error instanceof ApiError) {
      throw error;
    }

    // Genuine transport failure (server down, DNS, abort).
    const cached = method === 'GET' && cache ? readCache<T>(cacheKey) : undefined;
    if (cached !== undefined) {
      logger.warn(`API ${method} ${endpoint} failed, returning cached data`);
      if (!options.quiet) toast.info('Показаны кэшированные данные (ошибка сети)');
      return cached;
    }

    logger.error(`Network error during ${method} request to ${endpoint}`, error);
    if (!options.quiet) toast.error('Ошибка соединения с сервером. Попробуйте позже.');
    throw error;
  }
}

export class ApiService {
  static invalidateAccount (steamId: string) {
    invalidateCachedPaths(path => {
      const [resource, ...segments] = path.split('/');
      return (resource === 'user' || resource === 'steam-api') && segments.includes(steamId);
    });
  }

  static async get<T> (endpoint: string, signal?: AbortSignal, cache = true, quiet = false): Promise<T> {
    return await request<T>(endpoint, { method: 'GET', signal, cache, quiet });
  }

  static async post<T> (endpoint: string, data: unknown): Promise<T> {
    return await request<T>(endpoint, { method: 'POST', data });
  }

  static async put<T> (endpoint: string, data: unknown = {}, options?: Pick<RequestOptions, 'signal' | 'quiet'>): Promise<T> {
    return await request<T>(endpoint, { method: 'PUT', data, ...options });
  }

  static async delete<T> (endpoint: string): Promise<T> {
    return await request<T>(endpoint, { method: 'DELETE' });
  }
}
