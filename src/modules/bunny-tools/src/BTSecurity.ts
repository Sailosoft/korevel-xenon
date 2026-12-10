// BTSecurity.ts — shared constants for the Bunny Tools API guard.
//
// `NEXT_PUBLIC_*` values are inlined at build time and therefore visible to the
// browser. This token is a defense-in-depth guard (same pattern as Bunny
// Studio), not authentication: the app stays local-first and single-user.

export const BT_API_TOKEN_HEADER = "x-bunny-tools-token";
export const BT_API_TOKEN_ENV = "NEXT_PUBLIC_BUNNY_TOOLS_API_TOKEN";

/** Read the configured frontend token (empty string when unset). */
export function btApiToken(): string {
  return process.env.NEXT_PUBLIC_BUNNY_TOOLS_API_TOKEN ?? "";
}

/**
 * Headers the browser must attach to `/api/bunny-tools/*` calls.
 * Returns an empty object when no token is configured (local/dev mode).
 */
export function btApiHeaders(): Record<string, string> {
  const token = btApiToken();
  return token ? { [BT_API_TOKEN_HEADER]: token } : {};
}
