import { setAccessToken, clearAccessToken } from "../utils/token";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

interface AuthResponse {
  success: boolean;
  message: string;
  data?: {
    user: AuthUser;
    accessToken: string;
  };
}

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function authenticate(
  endpoint: "register" | "login",
  credentials: Record<string, string | boolean>
): Promise<AuthUser> {
  const response = await fetch(`${API_URL}/auth/${endpoint}`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(credentials),
  });

  const result: AuthResponse = await response.json();

  if (!response.ok || !result.success || !result.data) {
    throw new Error(result.message || "Authentication failed.");
  }

  setAccessToken(result.data.accessToken);

  return result.data.user;
}

export function register(
  name: string,
  email: string,
  password: string
): Promise<AuthUser> {
  return authenticate("register", { name, email, password });
}

export function login(
  email: string,
  password: string,
  rememberMe: boolean
): Promise<AuthUser> {
  return authenticate("login", { email, password, rememberMe });
}

export async function refreshSession(): Promise<AuthUser> {
  const response = await fetch(`${API_URL}/auth/refresh`, {
    method: "POST",
    credentials: "include",
  });

  const result: AuthResponse = await response.json();

  if (!response.ok || !result.success || !result.data) {
    clearAccessToken();
    throw new Error(result.message || "Session restoration failed.");
  }

  setAccessToken(result.data.accessToken);

  return result.data.user;
}

export async function logout(): Promise<void> {
  try {
    await fetch(`${API_URL}/auth/logout`, {
      method: "POST",
      credentials: "include",
    });
  } finally {
    clearAccessToken();
  }
}
