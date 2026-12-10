// proxy.ts — Next.js 16 request proxy (formerly Middleware)
//
// Guards the Bunny API namespaces so they can only be accessed by our own
// frontend:
//
//   1. Same-origin check — browsers send an `Origin` header on cross-site and
//      same-site POST/fetch requests; reject any request whose Origin does not
//      match the app's own origin (CSRF / cross-site protection).
//   2. Frontend token check — per namespace:
//        /api/bunny-studio/* → x-bunny-studio-token
//        /api/bunny-tools/*  → x-bunny-tools-token
//
// When a namespace token is not configured (local/dev), that token check is
// skipped but the same-origin check still applies. `SAME_ORIGIN=false`
// bypasses the same-origin check.

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  BT_API_TOKEN_ENV,
  BT_API_TOKEN_HEADER,
} from "./modules/bunny-tools/src/BTSecurity";

const BS_API_TOKEN_HEADER = "x-bunny-studio-token";
const BS_API_TOKEN_ENV = "NEXT_PUBLIC_BUNNY_STUDIO_API_TOKEN";
const SAME_ORIGIN_ENV = "SAME_ORIGIN";

function isSameOriginEnforced(): boolean {
  return process.env[SAME_ORIGIN_ENV]?.toLowerCase() !== "false";
}

function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const requestUrl = new URL(request.url);
  const target = new URL(origin);
  return (
    target.protocol === requestUrl.protocol && target.host === requestUrl.host
  );
}

export function proxy(request: NextRequest) {
  if (isSameOriginEnforced() && !isSameOrigin(request)) {
    return NextResponse.json(
      {
        error:
          "Forbidden: cross-origin access to the Bunny API is not allowed.",
      },
      { status: 403 },
    );
  }

  const isTools = request.nextUrl.pathname.startsWith("/api/bunny-tools");
  const tokenEnv = isTools ? BT_API_TOKEN_ENV : BS_API_TOKEN_ENV;
  const tokenHeader = isTools ? BT_API_TOKEN_HEADER : BS_API_TOKEN_HEADER;

  const expected = process.env[tokenEnv];
  if (expected) {
    const supplied = request.headers.get(tokenHeader);
    if (!supplied || supplied !== expected) {
      return NextResponse.json(
        { error: "Forbidden: missing or invalid frontend token." },
        { status: 403 },
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/bunny-studio/:path*", "/api/bunny-tools/:path*"],
};
