import { cookies } from "next/headers";

/**
 * Google OAuth 2.0 plumbing for the Classroom integration.
 *
 * The app has no database, so the Google session is stored in a single
 * httpOnly cookie holding the access token, the refresh token and the
 * account profile. Cookies are only readable server-side.
 */

const AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const USERINFO_ENDPOINT = "https://openidconnect.googleapis.com/v1/userinfo";

export const GOOGLE_TOKEN_COOKIE = "eduplay_google";
export const OAUTH_STATE_COOKIE = "eduplay_oauth_state";

/** Read-only Classroom scopes: classes, classwork materials, announcements. */
export const CLASSROOM_SCOPES = [
  "openid",
  "email",
  "profile",
  "https://www.googleapis.com/auth/classroom.courses.readonly",
  "https://www.googleapis.com/auth/classroom.courseworkmaterials.readonly",
  "https://www.googleapis.com/auth/classroom.announcements.readonly",
] as const;

export interface GoogleCredentials {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export interface StoredGoogleTokens {
  access_token: string;
  refresh_token?: string;
  /** Epoch milliseconds at which access_token stops working. */
  expires_at: number;
  email: string;
  name?: string;
  picture?: string;
}

export interface GoogleAccount {
  email: string;
  name?: string;
  picture?: string;
}

export function getGoogleCredentials(): GoogleCredentials | null {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;

  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI?.trim() ||
    "http://localhost:3000/api/auth/google/callback";

  return { clientId, clientSecret, redirectUri };
}

export function isGoogleConfigured(): boolean {
  return getGoogleCredentials() !== null;
}

export function buildAuthorizationUrl(
  state: string,
  credentials: GoogleCredentials
): string {
  const params = new URLSearchParams({
    client_id: credentials.clientId,
    redirect_uri: credentials.redirectUri,
    response_type: "code",
    scope: CLASSROOM_SCOPES.join(" "),
    access_type: "offline",
    // Force the consent screen so Google always returns a refresh token.
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });

  return `${AUTH_ENDPOINT}?${params.toString()}`;
}

interface TokenResponse {
  access_token?: string;
  expires_in?: number;
  refresh_token?: string;
  error?: string;
  error_description?: string;
}

export class GoogleAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GoogleAuthError";
  }
}

async function requestTokens(
  body: URLSearchParams
): Promise<TokenResponse> {
  const response = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });

  const data = (await response.json().catch(() => ({}))) as TokenResponse;

  if (!response.ok || !data.access_token) {
    throw new GoogleAuthError(
      data.error_description ||
        data.error ||
        `Google token endpoint returned HTTP ${response.status}`
    );
  }

  return data;
}

async function fetchUserProfile(
  accessToken: string
): Promise<{ email: string; name?: string; picture?: string }> {
  try {
    const response = await fetch(USERINFO_ENDPOINT, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
    if (!response.ok) return { email: "" };

    const profile = (await response.json()) as {
      email?: string;
      name?: string;
      picture?: string;
    };

    return {
      email: profile.email ?? "",
      name: profile.name,
      picture: profile.picture,
    };
  } catch {
    return { email: "" };
  }
}

export async function exchangeCodeForTokens(
  code: string,
  credentials: GoogleCredentials
): Promise<StoredGoogleTokens> {
  const data = await requestTokens(
    new URLSearchParams({
      code,
      client_id: credentials.clientId,
      client_secret: credentials.clientSecret,
      redirect_uri: credentials.redirectUri,
      grant_type: "authorization_code",
    })
  );

  const profile = await fetchUserProfile(data.access_token as string);

  return {
    access_token: data.access_token as string,
    refresh_token: data.refresh_token,
    expires_at: Date.now() + (data.expires_in ?? 3600) * 1000,
    ...profile,
  };
}

export function serializeTokens(tokens: StoredGoogleTokens): string {
  return JSON.stringify(tokens);
}

export function parseTokens(raw: string | undefined): StoredGoogleTokens | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredGoogleTokens>;
    if (
      typeof parsed?.access_token !== "string" ||
      typeof parsed?.expires_at !== "number"
    ) {
      return null;
    }
    return {
      access_token: parsed.access_token,
      refresh_token: parsed.refresh_token,
      expires_at: parsed.expires_at,
      email: parsed.email ?? "",
      name: parsed.name,
      picture: parsed.picture,
    };
  } catch {
    return null;
  }
}

/** Reads the stored Google session from the request cookies. */
export function readStoredTokens(): StoredGoogleTokens | null {
  try {
    return parseTokens(cookies().get(GOOGLE_TOKEN_COOKIE)?.value);
  } catch {
    return null;
  }
}

/** Public account info for the UI (never exposes the tokens themselves). */
export function getGoogleAccount(): GoogleAccount | null {
  const tokens = readStoredTokens();
  if (!tokens) return null;
  return {
    email: tokens.email,
    name: tokens.name,
    picture: tokens.picture,
  };
}

const EXPIRY_SKEW_MS = 60_000;

/**
 * Returns a usable access token, refreshing it with the stored refresh token
 * when it has expired. Returns null when the user must reconnect.
 */
export async function getGoogleAccessToken(): Promise<string | null> {
  const tokens = readStoredTokens();
  if (!tokens) return null;

  if (tokens.expires_at > Date.now() + EXPIRY_SKEW_MS) {
    return tokens.access_token;
  }

  const credentials = getGoogleCredentials();
  if (!credentials || !tokens.refresh_token) return null;

  try {
    const data = await requestTokens(
      new URLSearchParams({
        client_id: credentials.clientId,
        client_secret: credentials.clientSecret,
        refresh_token: tokens.refresh_token,
        grant_type: "refresh_token",
      })
    );

    // Server components cannot write cookies, so the refreshed token is used
    // for this request only; the next request refreshes again as needed.
    return data.access_token ?? null;
  } catch {
    return null;
  }
}
