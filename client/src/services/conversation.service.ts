import type {
  Conversation,
  ConversationFolder,
  ConversationTag,
} from "../types/chat";
import { getAccessToken } from "../utils/token";
import { refreshSession } from "./auth.service";

export interface ConversationData {
  conversations: Conversation[];
  folders: ConversationFolder[];
  tags: ConversationTag[];
  syncVersion: number;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:5000/api";

let refreshPromise: Promise<unknown> | null = null;

async function refreshAccessToken(): Promise<void> {
  if (!refreshPromise) {
    refreshPromise = refreshSession().finally(() => {
      refreshPromise = null;
    });
  }

  await refreshPromise;
}

async function authenticatedFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const sendRequest = (token: string) => {
    const headers = new Headers(options.headers);
    headers.set("Content-Type", "application/json");
    headers.set("Authorization", `Bearer ${token}`);

    return fetch(url, {
      ...options,
      headers,
    });
  };

  const initialToken = getAccessToken();

  if (!initialToken) {
    throw new Error("Authentication required. Please log in again.");
  }

  let response = await sendRequest(initialToken);

  if (response.status !== 401) {
    return response;
  }

  const currentToken = getAccessToken();

  if (currentToken === initialToken) {
    await refreshAccessToken();
  }

  const refreshedToken = getAccessToken();

  if (!refreshedToken) {
    throw new Error("Authentication required. Please log in again.");
  }

  response = await sendRequest(refreshedToken);

  return response;
}

export async function getConversationData(): Promise<ConversationData> {
  const response = await authenticatedFetch(`${API_URL}/conversations`, { cache: "no-store" });

  const result: ApiResponse<ConversationData> = await response.json();

  if (!response.ok || !result.success || !result.data) {
    throw new Error(result.message || "Failed to load conversation history.");
  }

  return result.data;
}

async function fetchWithRetry(
  url: string,
  options: RequestInit,
  maxAttempts = 3
): Promise<Response> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const response = await authenticatedFetch(url, options);

      if (response.status < 500 || response.status >= 600 || attempt === maxAttempts - 1) {
        return response;
      }
    } catch (error) {
      if (!(error instanceof TypeError) || attempt === maxAttempts - 1) {
        throw error;
      }
    }

    await new Promise((resolve) =>
      window.setTimeout(resolve, 500 * 2 ** attempt)
    );
  }

  throw new Error("Conversation sync failed after multiple attempts.");
}

export class ConversationSyncConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConversationSyncConflictError";
  }
}

let syncQueue: Promise<void> = Promise.resolve();

export function syncConversationData(
  data: Omit<ConversationData, "syncVersion">,
  expectedSyncVersion: number,
  onVersionUpdated: (version: number) => void
): Promise<void> {
  const syncOperation = syncQueue.then(async () => {
    const payload = JSON.stringify({
      ...data,
      syncVersion: expectedSyncVersion,
    });

    const response = await fetchWithRetry(`${API_URL}/conversations`, {
      method: "PUT",
      body: payload,
    });

    const result: ApiResponse<{ syncVersion: number }> = await response.json();

    if (response.status === 409) {
      throw new ConversationSyncConflictError(
        result.message || "Conversation data changed on another device. Reload before syncing."
      );
    }

    if (!response.ok || !result.success || !result.data) {
      throw new Error(result.message || "Failed to save conversation history.");
    }

    onVersionUpdated(result.data.syncVersion);
  });

  syncQueue = syncOperation.catch(() => {});

  return syncOperation;
}
