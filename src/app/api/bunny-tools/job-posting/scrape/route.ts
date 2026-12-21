// route.ts — Bunny Tools job posting URL scraper (Indeed PH / JobStreet PH).
// Best-effort server-side fetch; anti-bot blocks return a clear error so the
// user can paste the posting manually.

import { spawn } from "node:child_process";
import {
  BT_API_TOKEN_ENV,
  BT_API_TOKEN_HEADER,
} from "@/src/modules/bunny-tools/src/BTSecurity";
import {
  btExtractJobPostingContent,
  btIsAllowedScrapeUrl,
  btJobStreetJobId,
  btNormalizeScrapeUrl,
  btParseJobStreetGraphQl,
} from "@/src/modules/bunny-tools/src/modules/tools/job-posting/BTJobPosting.Scrape";

const MAX_HTML_CHARS = 2_000_000;
const JOBSTREET_GRAPHQL_URL = "https://ph.jobstreet.com/graphql";
const JOBSTREET_JOB_DETAILS_QUERY =
  "query jobDetails($jobId: ID!) { jobDetails(id: $jobId) { job { " +
  "title advertiser { name } content(platform: WEB) salary { label } " +
  "location { label } workTypes { label } } } }";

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

// Cloudflare rejects Node's TLS fingerprint (and its fetch) with HTTP 403 even
// though the SEEK GraphQL API itself is open. Shelling out to curl, whose TLS
// stack passes, is the reliable way to query it from this server.
const CURL_BIN = process.platform === "win32" ? "curl.exe" : "curl";

function postJsonWithCurl(
  url: string,
  payload: string,
  headers: Record<string, string>,
  timeoutMs: number,
): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const args = [
      "-sS",
      "--max-time",
      String(Math.ceil(timeoutMs / 1000)),
      "-X",
      "POST",
      "-w",
      "\n%{http_code}",
      "--data-binary",
      "@-",
    ];
    for (const [name, value] of Object.entries(headers)) {
      args.push("-H", `${name}: ${value}`);
    }
    args.push(url);

    const child = spawn(CURL_BIN, args, {
      windowsHide: true,
      stdio: ["pipe", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => child.kill(), timeoutMs + 1000);
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk: string) => {
      stderr += chunk;
    });
    child.on("error", (error: NodeJS.ErrnoException) => {
      clearTimeout(timer);
      if (error.code === "ENOENT") {
        reject(new Error(`The ${CURL_BIN} binary is not installed on this server.`));
        return;
      }
      reject(error);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code !== 0) {
        reject(new Error(stderr.trim() || `curl exited with code ${code}.`));
        return;
      }
      const separator = stdout.lastIndexOf("\n");
      if (separator === -1) {
        reject(new Error("Unexpected response from JobStreet."));
        return;
      }
      const status = Number.parseInt(stdout.slice(separator + 1).trim(), 10);
      resolve({ status, body: stdout.slice(0, separator) });
    });
    child.stdin.end(payload, "utf8");
  });
}

// JobStreet HTML pages are Cloudflare-challenged (HTTP 403), but the SEEK
// GraphQL API that backs those pages is not. Query it directly by job id.
async function fetchJobStreetJob(
  jobId: string,
): Promise<{ content: string; title?: string } | null> {
  const { status, body } = await postJsonWithCurl(
    JOBSTREET_GRAPHQL_URL,
    JSON.stringify({
      operationName: "jobDetails",
      variables: { jobId },
      query: JOBSTREET_JOB_DETAILS_QUERY,
    }),
    {
      "Content-Type": "application/json",
      Accept: "application/json",
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
      "seek-request-brand": "jobstreet",
      "seek-request-country": "PH",
      Origin: "https://ph.jobstreet.com",
      Referer: "https://ph.jobstreet.com/",
    },
    15_000,
  );
  if (status < 200 || status >= 300) {
    throw new Error(`JobStreet API returned HTTP ${status}.`);
  }
  let payload: unknown = null;
  try {
    payload = JSON.parse(body);
  } catch {
    return null;
  }
  return btParseJobStreetGraphQl(payload);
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

    if (normalized.site === "jobstreet") {
      const jobId = btJobStreetJobId(normalized);
      if (!jobId) {
        return json(
          { error: "JobStreet URLs must match https://ph.jobstreet.com/job/{number}." },
          400,
        );
      }
      try {
        const job = await fetchJobStreetJob(jobId);
        if (!job) {
          return json(
            {
              error:
                "No job posting was found for that JobStreet URL. It may have expired or been removed — paste the job content manually instead.",
            },
            422,
          );
        }
        return json({
          content: job.content,
          title: job.title,
          source: "jobstreet",
          isViewjob: false,
        });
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
