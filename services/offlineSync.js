import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import BASE_URL from '../apiConfig';

const QUEUE_KEY = '@wara/offlineQueue';
const CACHE_PREFIX = '@wara/cache/';
const SESSION_KEY = '@wara/session';
const SESSION_SECRET_KEY = 'wara.sessionSecret';
const SESSION_CREDENTIALS_FALLBACK_KEY = '@wara/sessionCredentialsFallback';

let syncInProgress = false;

const getHeaders = (token, extraHeaders = {}) => ({
  Accept: 'application/json',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
  ...extraHeaders,
});

const isNetworkError = (error) =>
  !error?.response ||
  error?.code === 'ECONNABORTED' ||
  /network|timeout|internet|offline/i.test(error?.message || '');

const readJson = async (key, fallback) => {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.error(`Failed to read storage key ${key}:`, error);
    return fallback;
  }
};

const writeJson = async (key, value) => {
  await AsyncStorage.setItem(key, JSON.stringify(value));
};

export const saveSession = async (session) => {
  const { password, ...rest } = session || {};
  const normalizedAccountNumber = String(session?.account_number ?? '').trim();
  const credentialsPayload = {
    account_number: normalizedAccountNumber,
    password,
  };

  await writeJson(SESSION_KEY, {
    ...rest,
    account_number: normalizedAccountNumber,
  });

  if (password) {
    await writeJson(SESSION_CREDENTIALS_FALLBACK_KEY, credentialsPayload);

    try {
      await SecureStore.setItemAsync(
        SESSION_SECRET_KEY,
        JSON.stringify(credentialsPayload)
      );
    } catch (error) {
      console.error('SecureStore save failed, AsyncStorage fallback remains in use:', error);
    }
  }
};

export const loadSession = async () => {
  const [session, secureCredentialBlob, fallbackCredentials] = await Promise.all([
    readJson(SESSION_KEY, null),
    SecureStore.getItemAsync(SESSION_SECRET_KEY).catch((error) => {
      console.error('SecureStore read failed, trying AsyncStorage fallback:', error);
      return null;
    }),
    readJson(SESSION_CREDENTIALS_FALLBACK_KEY, null),
  ]);

  const credentials = secureCredentialBlob
    ? JSON.parse(secureCredentialBlob)
    : fallbackCredentials;
  return {
    ...session,
    credentials,
  };
};

export const clearSession = async () => {
  await Promise.all([
    AsyncStorage.removeItem(SESSION_KEY),
    AsyncStorage.removeItem(SESSION_CREDENTIALS_FALLBACK_KEY),
    SecureStore.deleteItemAsync(SESSION_SECRET_KEY),
  ]);
};

export const getCacheKey = (cacheKey) => `${CACHE_PREFIX}${cacheKey}`;

export const getCachedData = async (cacheKey, fallback = null) =>
  readJson(getCacheKey(cacheKey), fallback);

export const setCachedData = async (cacheKey, data) =>
  writeJson(getCacheKey(cacheKey), data);

export const updateCachedData = async (cacheKey, updater, fallback = []) => {
  const current = await getCachedData(cacheKey, fallback);
  const next = updater(current);
  await setCachedData(cacheKey, next);
  return next;
};

export const cachedGet = async ({
  cacheKey,
  url,
  token,
  fallbackData = [],
  transformResponse = (response) => response.data,
}) => {
  try {
    const response = await axios.get(url, {
      headers: getHeaders(token),
    });
    const data = transformResponse(response);
    await setCachedData(cacheKey, data);
    return { data, offline: false };
  } catch (error) {
    const cached = await getCachedData(cacheKey, fallbackData);
    if (
      (Array.isArray(cached) && cached.length > 0) ||
      (!Array.isArray(cached) && cached)
    ) {
      return { data: cached, offline: true };
    }

    throw error;
  }
};

export const getQueue = async () => readJson(QUEUE_KEY, []);

export const getQueueCount = async () => {
  const queue = await getQueue();
  return queue.length;
};

export const enqueueRequest = async ({
  method,
  path,
  data = null,
  token,
  description,
}) => {
  const queue = await getQueue();
  const item = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    method: method.toUpperCase(),
    path,
    data,
    token,
    description,
    createdAt: new Date().toISOString(),
  };

  queue.push(item);
  await writeJson(QUEUE_KEY, queue);
  return item;
};

export const getNetworkStatus = async () => {
  const state = await NetInfo.fetch();
  return Boolean(state.isConnected && state.isInternetReachable !== false);
};

export const performRequestOrQueue = async ({
  method,
  path,
  data = null,
  token,
  description,
  headers = {},
}) => {
  const online = await getNetworkStatus();

  if (!online) {
    await enqueueRequest({ method, path, data, token, description });
    return { queued: true, response: null };
  }

  try {
    const response = await axios({
      method,
      url: `${BASE_URL}${path}`,
      data,
      headers: getHeaders(token, headers),
    });

    return { queued: false, response };
  } catch (error) {
    if (isNetworkError(error)) {
      await enqueueRequest({ method, path, data, token, description });
      return { queued: true, response: null };
    }

    throw error;
  }
};

export const syncQueuedRequests = async () => {
  if (syncInProgress) {
    const pending = await getQueueCount();
    return { synced: 0, failed: 0, pending };
  }

  const online = await getNetworkStatus();
  if (!online) {
    const pending = await getQueueCount();
    return { synced: 0, failed: 0, pending };
  }

  syncInProgress = true;

  try {
    const queue = await getQueue();
    const remaining = [];
    let synced = 0;
    let failed = 0;

    for (const item of queue) {
      try {
        await axios({
          method: item.method,
          url: `${BASE_URL}${item.path}`,
          data: item.data,
          headers: getHeaders(item.token, {
            'Content-Type': 'application/json',
          }),
        });
        synced += 1;
      } catch (error) {
        failed += 1;
        remaining.push(item);

        if (isNetworkError(error)) {
          break;
        }
      }
    }

    await writeJson(QUEUE_KEY, remaining);
    return { synced, failed, pending: remaining.length };
  } finally {
    syncInProgress = false;
  }
};
