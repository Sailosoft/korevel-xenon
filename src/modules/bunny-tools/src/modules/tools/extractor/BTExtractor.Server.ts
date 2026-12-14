"use server";

import { btGenerateStructured } from "../../generation/BTGeneration.Server";
import type { BTRunContext } from "../../../types/BTTypes";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";
import { BT_LIMITS } from "../../../btFunctions";
import {
  BT_EXTRACTOR_BASE_SYSTEM,
  type BTExtractorInput,
  type BTExtractorOutput,
} from "./BTExtractor.Prompt";
import {
  btExtractorMode,
  btNormalizeExtractorResult,
} from "./BTExtractor.Modes";

export async function btRunExtractor(
  input: BTExtractorInput,
  context?: BTRunContext,
): Promise<BTExtractorOutput> {
  if (!input.document.trim()) throw new Error("Paste or upload a document first.");
  const mode = btExtractorMode(input.mode);
  const document = input.document.slice(0, BT_LIMITS.heavyTextField);

  try {
    const { system, user } = btBuildPrompt({
      baseSystem: `${BT_EXTRACTOR_BASE_SYSTEM}\n\n${mode.system}`,
      template: mode.template,
      input: {},
      context,
      extraBlock: `## Document\n\n${document}`,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: mode.schema,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: mode.maxToken,
    });

    const normalized = mode.normalize
      ? mode.normalize(result)
      : btNormalizeExtractorResult(result);

    return { mode: mode.id, ...normalized };
  } catch (error) {
    throw btNormalizeToolError("extractor", error);
  }
}
