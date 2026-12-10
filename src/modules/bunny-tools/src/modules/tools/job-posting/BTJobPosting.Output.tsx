"use client";

// BTJobPosting.Output.tsx — renders the normalized sections layer. The full
// typed analysis is still saved/exported via the generic path.

import { BTSectionList } from "../../shared/BTStructuredView";
import type { BTJobPostingOutput } from "./BTJobPosting.Prompt";

export interface BTJobPostingOutputViewProps {
  output: BTJobPostingOutput;
}

export function BTJobPostingOutputView({
  output,
}: BTJobPostingOutputViewProps) {
  return <BTSectionList sections={output.sections} />;
}

export default BTJobPostingOutputView;
