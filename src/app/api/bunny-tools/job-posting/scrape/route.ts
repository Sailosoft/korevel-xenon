// route.ts — Bunny Tools job posting URL scraper (Indeed PH / JobStreet PH).
// Best-effort server-side fetch; anti-bot blocks return a clear error so the
// user can paste the posting manually.

import {
  BT_API_TOKEN_ENV,
  BT_API_TOKEN_HEADER,
} from "@/src/modules/bunny-tools/src/BTSecurity";
import {
  btExtractJobPostingContent,
  btIsAllowedScrapeUrl,
  btNormalizeScrapeUrl,
} from "@/src/modules/bunny-tools/src/modules/tools/job-posting/BTJobPosting.Scrape";

const MAX_HTML_CHARS = 2_000_000;

function assertFrontendOnly(req: Request): Response | null {
  const expected = process.env[BT_API_TOKEN_ENV];
  if (!expected) return null;
  const supplied = req.headers.get(BT_API_TOKEN_HEADER);
  if (!supplied || supplied !== expected) {
    return new Response(
      JSON.stringify({ error: "Forbidden: missing or invalid frontend token." }),
      { status: 403, headers: { "Content-Type": "application/json" } },
    );
  }
  return null;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function fetchWithAllowlistedRedirects(url: URL): Promise<Response> {
  let current = url;
  for (let hop = 0; hop < 4; hop += 1) {
    const response = await fetch(current.toString(), {
      method: "GET",
      redirect: "manual",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-PH,en;q=0.9",
      },
      signal: AbortSignal.timeout(15_000),
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) return response;
      const next = new URL(location, current);
      if (next.protocol !== "https:" || !btIsAllowedScrapeUrl(next.toString())) {
        throw new Error("The job page redirected to an unsupported host.");
      }
      current = next;
      continue;
    }
    return response;
  }
  throw new Error("Too many redirects while fetching the job posting.");
}

export async function POST(req: Request) {
  const denied = assertFrontendOnly(req);
  if (denied) return denied;

  try {
    const body = (await req.json().catch(() => null)) as { url?: unknown } | null;
    const rawUrl = typeof body?.url === "string" ? body.url.trim() : "";
    if (!rawUrl) return json({ error: "A job posting URL is required." }, 400);

    let normalized;
    try {
      normalized = btNormalizeScrapeUrl(rawUrl);
    } catch (urlError) {
      return json(
        { error: urlError instanceof Error ? urlError.message : "Unsupported URL." },
        400,
      );
    }

    let response: Response;
    try {
      response = await fetchWithAllowlistedRedirects(normalized.url);
    } catch (fetchError) {
      return json(
        {
          error:
            fetchError instanceof Error
              ? `Could not fetch the job posting: ${fetchError.message}`
              : "Could not fetch the job posting.",
        },
        502,
      );
    }

    if (!response.ok) {
      return json(
        {
          error: `The job site returned HTTP ${response.status}. It may be blocking automated requests — paste the job content manually instead.`,
        },
        422,
      );
    }

    let html = await response.text();
    if (html.length > MAX_HTML_CHARS) html = html.slice(0, MAX_HTML_CHARS);

    let result;
    try {
      result = btExtractJobPostingContent(html, normalized);
    } catch (parseError) {
      return json(
        {
          error:
            parseError instanceof Error
              ? parseError.message
              : "Could not parse the job posting page.",
        },
        422,
      );
    }

    if (!result.content.trim()) {
      return json(
        {
          error:
            "No job description could be extracted from that URL. The page may require JavaScript or block scraping — paste the content manually.",
        },
        422,
      );
    }

    return json(result);
  } catch (error) {
    console.error("[BT Job Posting Scrape]", error);
    return json(
      {
        error:
          error instanceof Error ? error.message : "Failed to scrape the job posting.",
      },
      500,
    );
  }
}
