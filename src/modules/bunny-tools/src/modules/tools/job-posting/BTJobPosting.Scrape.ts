// BTJobPosting.Scrape.ts — pure URL validation + HTML extraction helpers for
// Indeed PH and JobStreet PH job postings. Used only by the scrape API route.

export type BTJobPostingScrapeSite = "indeed" | "jobstreet";

export interface BTNormalizedScrapeUrl {
  url: URL;
  site: BTJobPostingScrapeSite;
  isViewjob: boolean;
}

export interface BTJobPostingScrapeResult {
  content: string;
  title?: string;
  source: BTJobPostingScrapeSite;
  isViewjob: boolean;
}

const ALLOWED_HOSTS = new Set(["ph.indeed.com", "ph.jobstreet.com"]);

export function btNormalizeScrapeUrl(raw: string): BTNormalizedScrapeUrl {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new Error("Enter a valid URL.");
  }
  if (url.protocol !== "https:") {
    throw new Error("Only https URLs are supported.");
  }
  if (!ALLOWED_HOSTS.has(url.hostname.toLowerCase())) {
    throw new Error("Only Indeed Philippines (ph.indeed.com) and JobStreet Philippines (ph.jobstreet.com) URLs are supported.");
  }
  if (url.hostname.toLowerCase() === "ph.indeed.com") {
    const isViewjob = /^\/viewjob\/?$/i.test(url.pathname);
    return { url, site: "indeed", isViewjob };
  }
  if (!/^\/job\/\d+\/?$/.test(url.pathname)) {
    throw new Error("JobStreet URLs must match https://ph.jobstreet.com/job/{number}.");
  }
  return { url, site: "jobstreet", isViewjob: false };
}

export function btIsAllowedScrapeUrl(raw: string): boolean {
  try {
    btNormalizeScrapeUrl(raw);
    return true;
  } catch {
    return false;
  }
}

/** Extract the numeric JobStreet job id from a normalized JobStreet URL. */
export function btJobStreetJobId(normalized: BTNormalizedScrapeUrl): string | null {
  if (normalized.site !== "jobstreet") return null;
  const match = /^\/job\/(\d+)\/?$/.exec(normalized.url.pathname);
  return match ? match[1] : null;
}

function decodeEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_match, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#(\d+);/g, (_match, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    });
}

/** Strip scripts/styles/tags and produce readable plain text with line breaks. */
export function btHtmlToText(html: string): string {
  const withoutBlocks = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ");
  const withBreaks = withoutBlocks
    .replace(/<(?:br|hr)\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|li|h[1-6]|section|article|tr|ul|ol)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "- ");
  return decodeEntities(withBreaks.replace(/<[^>]+>/g, " "))
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter((line, index, lines) => line.length > 0 || (index > 0 && lines[index - 1]?.length > 0))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Extract the inner HTML of the first element referenced by `attr=value`. */
function extractElementByAttribute(
  html: string,
  attr: string,
  value: string,
): string {
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const openRe = new RegExp(
    `<([a-zA-Z0-9]+)(?=[^>]*\\b${attr}\\s*=\\s*["']${escaped}["'])[^>]*>`,
  );
  const open = openRe.exec(html);
  if (!open) return "";
  const tag = open[1];
  const startContent = open.index + open[0].length;
  const tagRe = new RegExp(`<(\\/?)${tag}\\b[^>]*>`, "gi");
  tagRe.lastIndex = startContent;
  let depth = 1;
  let match: RegExpExecArray | null;
  while ((match = tagRe.exec(html)) !== null) {
    if (match[1] === "/") {
      depth -= 1;
      if (depth === 0) return html.slice(startContent, match.index);
    } else if (!/\/>$/.test(match[0])) {
      depth += 1;
    }
  }
  return html.slice(startContent);
}

/** Extract the first JSON-LD JobPosting description/title if present. */
export function btExtractJsonLdJobPosting(
  html: string,
): { description: string; title?: string } | null {
  const scripts = html.matchAll(
    /<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  );
  for (const match of scripts) {
    try {
      const parsed = JSON.parse(match[1].trim()) as unknown;
      const queue: unknown[] = Array.isArray(parsed) ? [...parsed] : [parsed];
      while (queue.length > 0) {
        const item = queue.shift();
        if (!item || typeof item !== "object") continue;
        if (Array.isArray(item)) {
          queue.push(...item);
          continue;
        }
        const record = item as Record<string, unknown>;
        if (record["@graph"]) queue.push(record["@graph"]);
        const type = record["@type"];
        const types = Array.isArray(type) ? type : [type];
        const isJobPosting = types.some(
          (entry) => typeof entry === "string" && /JobPosting/i.test(entry),
        );
        if (
          isJobPosting ||
          (typeof record.description === "string" && record.description.length > 80)
        ) {
          const description =
            typeof record.description === "string"
              ? btHtmlToText(record.description)
              : "";
          if (description) {
            return {
              description,
              title: typeof record.title === "string" ? record.title.trim() : undefined,
            };
          }
        }
      }
    } catch {
      // Ignore malformed JSON-LD and try the next script.
    }
  }
  return null;
}

function extractById(html: string, id: string): string {
  return extractElementByAttribute(html, "id", id);
}

function extractByTestId(html: string, testId: string): string {
  return extractElementByAttribute(html, "data-testid", testId);
}

function firstMeaningfulText(html: string): string {
  return btHtmlToText(html);
}

export function btParseIndeedHtml(
  html: string,
  isViewjob: boolean,
): { content: string; title?: string } {
  if (isViewjob) {
    // viewjob URLs: do not depend on data-testid="viewjob-main-content".
    const jsonLd = btExtractJsonLdJobPosting(html);
    if (jsonLd) return { content: jsonLd.description, title: jsonLd.title };
    const byId =
      extractById(html, "jobDescriptionText") ||
      extractElementByAttribute(html, "class", "jobsearch-JobComponent-description");
    if (byId) {
      const content = btHtmlToText(byId);
      if (content) return { content };
    }
    // Some viewjob responses embed the description in inline JSON data.
    const embedded = /"(?:jobDescription|sanitizedJobDescription)"\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(html);
    if (embedded?.[1]) {
      try {
        const decoded = JSON.parse(`"${embedded[1]}"`) as string;
        const content = btHtmlToText(decoded);
        if (content) return { content };
      } catch {
        // Fall through to general body extraction.
      }
    }
    return { content: firstMeaningfulText(html) };
  }

  const main = extractByTestId(html, "viewjob-main-content");
  if (main) {
    const content = btHtmlToText(main);
    if (content) return { content };
  }
  const jsonLd = btExtractJsonLdJobPosting(html);
  if (jsonLd) return { content: jsonLd.description, title: jsonLd.title };
  for (const id of ["jobDescriptionText", "jobDescription"]) {
    const block = extractById(html, id);
    if (block) {
      const content = btHtmlToText(block);
      if (content) return { content };
    }
  }
  return { content: firstMeaningfulText(html) };
}

export function btParseJobStreetHtml(html: string): {
  content: string;
  title?: string;
} {
  const jsonLd = btExtractJsonLdJobPosting(html);
  if (jsonLd) return { content: jsonLd.description, title: jsonLd.title };
  const selectors: Array<[string, string]> = [
    ["data-automation", "job-detail-description"],
    ["data-testid", "job-detail-description"],
    ["data-automation", "jobAdDetails"],
  ];
  for (const [attr, value] of selectors) {
    const block = extractElementByAttribute(html, attr, value);
    if (block) {
      const content = btHtmlToText(block);
      if (content) return { content };
    }
  }
  const articleMatch = /<article[\s\S]*?<\/article>/i.exec(html);
  if (articleMatch) {
    const content = btHtmlToText(articleMatch[0]);
    if (content) return { content };
  }
  return { content: firstMeaningfulText(html) };
}

function labelOf(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) {
    return value
      .map((item) => labelOf(item))
      .filter((item) => item.length > 0)
      .join(", ");
  }
  if (value && typeof value === "object") {
    const label = (value as Record<string, unknown>).label;
    if (typeof label === "string") return label.trim();
  }
  return "";
}

/** Parse the SEEK/JobStreet `jobDetails` GraphQL response into posting text. */
export function btParseJobStreetGraphQl(
  payload: unknown,
): { content: string; title?: string } | null {
  if (!payload || typeof payload !== "object") return null;
  const record = payload as Record<string, unknown>;
  if (Array.isArray(record.errors) && record.errors.length > 0) return null;
  const data = record.data;
  if (!data || typeof data !== "object") return null;
  const jobDetails = (data as Record<string, unknown>).jobDetails;
  if (!jobDetails || typeof jobDetails !== "object") return null;
  const job = (jobDetails as Record<string, unknown>).job;
  if (!job || typeof job !== "object") return null;
  const jobRecord = job as Record<string, unknown>;

  const title =
    typeof jobRecord.title === "string" ? jobRecord.title.trim() : undefined;
  const advertiser =
    jobRecord.advertiser && typeof jobRecord.advertiser === "object"
      ? (jobRecord.advertiser as Record<string, unknown>)
      : undefined;
  const company =
    advertiser && typeof advertiser.name === "string"
      ? advertiser.name.trim()
      : "";
  const location = labelOf(jobRecord.location);
  const workType = labelOf(jobRecord.workTypes);
  const salary = labelOf(jobRecord.salary);
  const description =
    typeof jobRecord.content === "string"
      ? btHtmlToText(jobRecord.content)
      : "";

  const lines: string[] = [];
  if (title) lines.push(`Title: ${title}`);
  if (company) lines.push(`Company: ${company}`);
  if (location) lines.push(`Location: ${location}`);
  if (workType) lines.push(`Employment type: ${workType}`);
  if (salary) lines.push(`Salary: ${salary}`);
  if (description) {
    lines.push("", "Description:", "", description);
  }
  const content = lines.join("\n").trim();
  if (!content) return null;
  return { content, title };
}

export function btExtractJobPostingContent(
  html: string,
  normalized: BTNormalizedScrapeUrl,
): BTJobPostingScrapeResult {
  const parsed =
    normalized.site === "indeed"
      ? btParseIndeedHtml(html, normalized.isViewjob)
      : btParseJobStreetHtml(html);
  return {
    content: parsed.content,
    title: parsed.title,
    source: normalized.site,
    isViewjob: normalized.isViewjob,
  };
}
