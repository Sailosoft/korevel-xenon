"use client";

// BTSavedOutputView.tsx — render a saved run with its tool's custom layout.
//
// Saved runs store the raw output payload, so dispatches on `run.toolId` rather
// than `contentType` (custom tools persist structured objects as "markdown").
// Each guard falls back to the generic `BTOutputView` when the stored shape does
// not match, so legacy or malformed runs never crash the feature page.
//
// Custom renderers are loaded lazily per tool to keep each tool page's bundle
// scoped; the generic fallback is a static import.

import dynamic from "next/dynamic";
import type { BTAiConfig, BTSavedRun } from "../../types/BTTypes";
import { BTOutputView } from "./BTOutputView";
import type { BTEmailResult } from "../tools/email/BTEmail.Prompt";
import type { BTBrainStormOutput } from "../tools/brainstorm/BTBrainStorm.Prompt";
import type { BTGamerOutput } from "../tools/gamer/BTGamer.Prompt";
import type { BTArchitectureOutput } from "../tools/architecture/BTArchitecture.Prompt";
import type { BTJobPostingOutput } from "../tools/job-posting/BTJobPosting.Prompt";
import type { BTMusicPoemOutput } from "../tools/music-poem/BTMusicPoem.Prompt";
import type { BTRoadMapOutput } from "../tools/roadmap/BTRoadMap.Prompt";
import type {
  BTDecisionCriterion,
  BTMentalModelInput,
  BTMentalModelOutput,
} from "../tools/mental-model/BTMentalModel.Prompt";

function BTLoading() {
  return (
    <p className="flex min-h-48 items-center justify-center p-6 text-sm text-[#8a7960]">
      Loading saved output…
    </p>
  );
}

const BTEmailOutput = dynamic(
  () =>
    import("../tools/email/BTEmail.Output").then((module) => module.BTEmailOutput),
  { ssr: false, loading: BTLoading },
);

const BTBrainStormOutputView = dynamic(
  () =>
    import("../tools/brainstorm/BTBrainStorm.Output").then(
      (module) => module.BTBrainStormOutputView,
    ),
  { ssr: false, loading: BTLoading },
);

const BTGamerOutputView = dynamic(
  () =>
    import("../tools/gamer/BTGamer.Output").then(
      (module) => module.BTGamerOutputView,
    ),
  { ssr: false, loading: BTLoading },
);

const BTArchitectureOutputView = dynamic(
  () =>
    import("../tools/architecture/BTArchitecture.Output").then(
      (module) => module.BTArchitectureOutputView,
    ),
  { ssr: false, loading: BTLoading },
);

const BTJobPostingOutputView = dynamic(
  () =>
    import("../tools/job-posting/BTJobPosting.Output").then(
      (module) => module.BTJobPostingOutputView,
    ),
  { ssr: false, loading: BTLoading },
);

const BTMusicPoemOutputView = dynamic(
  () =>
    import("../tools/music-poem/BTMusicPoem.Output").then(
      (module) => module.BTMusicPoemOutputView,
    ),
  { ssr: false, loading: BTLoading },
);

const BTRoadMapOutputView = dynamic(
  () =>
    import("../tools/roadmap/BTRoadMap.Output").then(
      (module) => module.BTRoadMapOutputView,
    ),
  { ssr: false, loading: BTLoading },
);

const BTMentalModelOutputView = dynamic(
  () =>
    import("../tools/mental-model/BTMentalModel.Output").then(
      (module) => module.BTMentalModelOutputView,
    ),
  { ssr: false, loading: BTLoading },
);

function btAsRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function btHasArray(
  record: Record<string, unknown> | null,
  key: string,
): boolean {
  return record !== null && Array.isArray(record[key]);
}

function btAsDecisionCriteria(value: unknown): BTDecisionCriterion[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === "object",
    )
    .map((item, index) => ({
      id: typeof item.id === "string" ? item.id : `criterion-${index}`,
      label: typeof item.label === "string" ? item.label : "",
      weight: typeof item.weight === "number" ? item.weight : 3,
    }))
    .filter((criterion) => criterion.label.trim().length > 0);
}

export interface BTSavedOutputViewProps {
  run: BTSavedRun;
}

export function BTSavedOutputView({ run }: BTSavedOutputViewProps) {
  const output = run.output;
  const record = btAsRecord(output);

  switch (run.toolId) {
    case "email": {
      if (typeof output === "string") {
        return (
          <BTEmailOutput
            result={{ mode: "standard", text: output }}
            plainText={run.contentType === "text"}
          />
        );
      }
      if (
        record &&
        (record.mode === "standard" ||
          record.mode === "structured" ||
          record.mode === "tones")
      ) {
        return (
          <BTEmailOutput
            result={output as unknown as BTEmailResult}
            plainText={false}
          />
        );
      }
      break;
    }

    case "brainstorm":
      if (btHasArray(record, "themeClusters")) {
        return (
          <BTBrainStormOutputView
            output={output as unknown as BTBrainStormOutput}
          />
        );
      }
      break;

    case "gamer":
      if (btHasArray(record, "ideas")) {
        return <BTGamerOutputView output={output as unknown as BTGamerOutput} />;
      }
      break;

    case "architecture":
      if (btHasArray(record, "sections") && btHasArray(record, "tradeoffs")) {
        return (
          <BTArchitectureOutputView
            output={output as unknown as BTArchitectureOutput}
          />
        );
      }
      break;

    case "job-posting":
      if (btHasArray(record, "sections")) {
        return (
          <BTJobPostingOutputView
            output={output as unknown as BTJobPostingOutput}
          />
        );
      }
      break;

    case "music-poem":
      if (
        btHasArray(record, "sections") &&
        typeof record?.title === "string"
      ) {
        return (
          <BTMusicPoemOutputView
            output={output as unknown as BTMusicPoemOutput}
          />
        );
      }
      break;

    case "roadmap":
      if (btHasArray(record, "phases")) {
        return (
          <BTRoadMapOutputView
            output={output as unknown as BTRoadMapOutput}
            aiConfig={{
              provider: run.provider as BTAiConfig["provider"],
              model: run.model,
            }}
          />
        );
      }
      break;

    case "mental-model":
      if (btHasArray(record, "options")) {
        const savedInput = btAsRecord(run.input) ?? {};
        return (
          <BTMentalModelOutputView
            output={output as unknown as BTMentalModelOutput}
            criteria={btAsDecisionCriteria(savedInput.criteria)}
            input={savedInput as unknown as Partial<BTMentalModelInput>}
          />
        );
      }
      break;

    default:
      break;
  }

  return (
    <BTOutputView
      output={run.output}
      contentType={run.contentType}
      emptyMessage="This saved run has no output."
    />
  );
}

export default BTSavedOutputView;
