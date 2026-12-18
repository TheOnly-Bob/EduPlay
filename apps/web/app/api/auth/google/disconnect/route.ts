import { NextResponse } from "next/server";
import { GOOGLE_TOKEN_COOKIE, OAUTH_STATE_COOKIE } from "@/lib/google";

export const dynamic = "force-dynamic";

/** Forgets the stored Google tokens (the Classroom connection is dropped). */
export async function POST() {
  const response = NextResponse.json({ success: true });

  for (const name of [GOOGLE_TOKEN_COOKIE, OAUTH_STATE_COOKIE]) {
    response.cookies.set({ name, value: "", path: "/", maxAge: 0 });
  }

  return response;
}
