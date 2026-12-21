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
import type { BTArticleOutput } from "../tools/article/BTArticle.Prompt";
import type { BTWorldBuilderOutput } from "../tools/world-builder/BTWorldBuilder.Prompt";
import type { BTExtractorOutput } from "../tools/extractor/BTExtractor.Prompt";
import type { BTTaskBuilderOutput } from "../tools/task-builder/BTTaskBuilder.Prompt";
import type { BTAppEditorOutput } from "../tools/app-editor/BTAppEditor.Types";
import type { BTMeetingNotesOutput } from "../tools/meeting-notes/BTMeetingNotes.Prompt";
import type { BTConversationBuilderOutput } from "../tools/conversation-builder/BTConversationBuilder.Prompt";
import type { BTDiagramCollection } from "../tools/diagram/BTDiagram.Types";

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

const BTArchitectureVersionedOutput = dynamic(
  () =>
    import("../tools/architecture/BTArchitecture.Output").then(
      (module) => module.BTArchitectureVersionedOutput,
    ),
  { ssr: false, loading: BTLoading },
);

const BTDiagramOutputView = dynamic(
  () =>
    import("../tools/diagram/BTDiagram.Output").then(
      (module) => module.BTDiagramOutputView,
    ),
  { ssr: false, loading: BTLoading },
);

const BTArticleOutputView = dynamic(
  () =>
    import("../tools/article/BTArticle.Output").then(
      (module) => module.BTArticleOutputView,
    ),
  { ssr: false, loading: BTLoading },
);

const BTWorldBuilderOutputView = dynamic(
  () =>
    import("../tools/world-builder/BTWorldBuilder.Output").then(
      (module) => module.BTWorldBuilderOutputView,
    ),
  { ssr: false, loading: BTLoading },
);

const BTExtractorOutputView = dynamic(
  () =>
    import("../tools/extractor/BTExtractor.Output").then(
      (module) => module.BTExtractorOutputView,
    ),
  { ssr: false, loading: BTLoading },
);

const BTTaskBuilderOutputView = dynamic(
  () =>
    import("../tools/task-builder/BTTaskBuilder.Output").then(
      (module) => module.BTTaskBuilderOutputView,
    ),
  { ssr: false, loading: BTLoading },
);

const BTAppEditorOutputView = dynamic(
  () =>
    import("../tools/app-editor/BTAppEditor.Output").then(
      (module) => module.BTAppEditorOutputView,
    ),
  { ssr: false, loading: BTLoading },
);

const BTMeetingNotesOutputView = dynamic(
  () =>
    import("../tools/meeting-notes/BTMeetingNotes.Output").then(
      (module) => module.BTMeetingNotesOutputView,
    ),
  { ssr: false, loading: BTLoading },
);

const BTConversationBuilderOutputView = dynamic(
  () =>
    import("../tools/conversation-builder/BTConversationBuilder.Output").then(
      (module) => module.BTConversationBuilderOutputView,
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
          <BTArchitectureVersionedOutput
            output={output as unknown as BTArchitectureOutput}
            versions={run.versions}
            currentVersionId={run.currentVersionId}
          />
        );
      }
      break;

    case "diagram":
      if (btHasArray(record, "diagrams")) {
        return (
          <BTDiagramOutputView
            output={output as unknown as BTDiagramCollection}
          />
        );
      }
      break;

    case "article":
      if (
        record &&
        btHasArray(record, "sections") &&
        typeof record.slug === "string"
      ) {
        return (
          <BTArticleOutputView output={output as unknown as BTArticleOutput} />
        );
      }
      break;

    case "world-builder":
      if (
        record &&
        btHasArray(record, "regions") &&
        record.map &&
        typeof record.map === "object" &&
        !Array.isArray(record.map)
      ) {
        return (
          <BTWorldBuilderOutputView
            output={output as unknown as BTWorldBuilderOutput}
          />
        );
      }
      break;

    case "extractor":
      if (
        record &&
        typeof record.mode === "string" &&
        btHasArray(record, "sections")
      ) {
        return (
          <BTExtractorOutputView output={output as unknown as BTExtractorOutput} />
        );
      }
      break;

    case "task-builder":
      if (record && btHasArray(record, "steps") && btHasArray(record, "checklist")) {
        return (
          <BTTaskBuilderOutputView
            output={output as unknown as BTTaskBuilderOutput}
          />
        );
      }
      break;

    case "app-editor":
      if (
        record &&
        record.files &&
        typeof record.files === "object" &&
        !Array.isArray(record.files)
      ) {
        return (
          <BTAppEditorOutputView
            output={output as unknown as BTAppEditorOutput}
            title={run.title}
          />
        );
      }
      break;

    case "meeting-notes":
      if (record && btHasArray(record, "actionItems")) {
        return (
          <BTMeetingNotesOutputView
            output={output as unknown as BTMeetingNotesOutput}
            title={run.title}
          />
        );
      }
      break;

    case "conversation-builder":
      if (record && btHasArray(record, "messages") && btHasArray(record, "participants")) {
        return (
          <BTConversationBuilderOutputView
            output={output as unknown as BTConversationBuilderOutput}
          />
        );
      }
      break;

    case "job-posting":
      if (btHasArray(record, "sections")) {
        const savedInput = btAsRecord(run.input);
        return (
          <BTJobPostingOutputView
            output={output as unknown as BTJobPostingOutput}
            sourceUrl={
              typeof savedInput?.url === "string" ? savedInput.url : undefined
            }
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
