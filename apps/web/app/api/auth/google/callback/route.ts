import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  GOOGLE_TOKEN_COOKIE,
  OAUTH_STATE_COOKIE,
  exchangeCodeForTokens,
  getGoogleCredentials,
  serializeTokens,
} from "@/lib/google";

export const dynamic = "force-dynamic";

/** Step 2 of the OAuth flow: Google redirects back here with a code. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const error = url.searchParams.get("error");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  if (error) {
    return NextResponse.redirect(
      new URL(`/subjects?google=denied&reason=${encodeURIComponent(error)}`, request.url)
    );
  }

  const credentials = getGoogleCredentials();
  if (!credentials) {
    return NextResponse.redirect(
      new URL("/subjects?google=not_configured", request.url)
    );
  }

  const expectedState = cookies().get(OAUTH_STATE_COOKIE)?.value;
  if (!state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(
      new URL("/subjects?google=state_mismatch", request.url)
    );
  }

  if (!code) {
    return NextResponse.redirect(
      new URL("/subjects?google=no_code", request.url)
    );
  }

  try {
    const tokens = await exchangeCodeForTokens(code, credentials);

    const response = NextResponse.redirect(
      new URL("/subjects?google=connected", request.url)
    );

    response.cookies.set({
      name: GOOGLE_TOKEN_COOKIE,
      value: serializeTokens(tokens),
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
      secure: process.env.NODE_ENV === "production",
    });

    response.cookies.set({
      name: OAUTH_STATE_COOKIE,
      value: "",
      path: "/",
      maxAge: 0,
    });

    return response;
  } catch (exchangeError) {
    const message =
      exchangeError instanceof Error
        ? exchangeError.message
        : "Échange du code OAuth impossible.";

    return NextResponse.redirect(
      new URL(
        `/subjects?google=exchange_failed&reason=${encodeURIComponent(message)}`,
        request.url
      )
    );
  }
}
