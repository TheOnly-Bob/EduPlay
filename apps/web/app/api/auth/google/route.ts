import { NextResponse } from "next/server";
import {
  OAUTH_STATE_COOKIE,
  buildAuthorizationUrl,
  getGoogleCredentials,
} from "@/lib/google";

export const dynamic = "force-dynamic";

/**
 * Step 1 of the OAuth flow: sends the user to Google's consent screen.
 * A random `state` value is stored in a short-lived cookie and verified in
 * the callback to protect against CSRF.
 */
export async function GET(request: Request) {
  const credentials = getGoogleCredentials();

  if (!credentials) {
    return NextResponse.redirect(
      new URL("/subjects?google=not_configured", request.url)
    );
  }

  const state = crypto.randomUUID();
  const response = NextResponse.redirect(
    buildAuthorizationUrl(state, credentials)
  );

  response.cookies.set({
    name: OAUTH_STATE_COOKIE,
    value: state,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10,
    secure: process.env.NODE_ENV === "production",
  });

  return response;
}
