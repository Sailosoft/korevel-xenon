// BTRegexGenerator.Prompt.ts — types + prompt for Regex Generator.

export type BTRegexMode = "single" | "log-parser" | "extraction-rules";

export interface BTRegexGeneratorInput {
  description: string;
  sampleText: string;
  flavor: string;
  mode: BTRegexMode;
  flags: string;
}

export interface BTRegexExplanationPart {
  part: string;
  meaning: string;
}

export interface BTRegexExample {
  input: string;
  matches: string[];
  groups: string[];
}

export interface BTRegexCaptureGroup {
  name: string;
  description: string;
}

export interface BTRegexExtractionRule {
  field: string;
  pattern: string;
  description: string;
}

export interface BTRegexGeneratorOutput {
  pattern: string;
  flags: string;
  flavor: string;
  explanation: BTRegexExplanationPart[];
  examples: BTRegexExample[];
  captureGroups: BTRegexCaptureGroup[];
  extractionRules: BTRegexExtractionRule[];
  edgeCases: string[];
  warnings: string[];
}

export const BT_REGEX_SYSTEM = `You are a regex expert. Build correct, readable regular expressions with named capture groups where supported. Explain how the expression is constructed piece by piece, provide concrete examples, identify edge cases, and call out flavor differences (JavaScript, Python, PCRE, Go, Java). Prefer safe patterns and warn about catastrophic backtracking or ReDoS risks. For log parsers, name fields in capture groups and map them to structured fields. For extraction rules, define a pattern per field.`;

export const BT_REGEX_TEMPLATE = `Create a regex solution.

Goal / description: {{description}}
Target flavor: {{flavor}}
Mode: {{mode}}
Requested flags: {{flags}}
Sample text:
{{sampleText}}

Return the main pattern, flags, flavor, token-by-token explanation, examples with matches, named capture groups, any extraction rules, edge cases, and warnings.`;
