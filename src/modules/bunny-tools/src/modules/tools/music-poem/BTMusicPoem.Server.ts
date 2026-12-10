"use server";

// BTMusicPoem.Server.ts — generate or refine lyrics/poetry.

import { btGenerateStructured } from "../../generation/BTGeneration.Server";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTRunContext } from "../../../types/BTTypes";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";
import {
  BT_MUSIC_POEM_SYSTEM,
  BT_MUSIC_POEM_TEMPLATE,
  btMusicLengthBlock,
  btMusicLengthTargets,
  type BTMusicPoemInput,
  type BTMusicPoemOutput,
} from "./BTMusicPoem.Prompt";
import { btClamp, BT_LIMITS } from "../../../btFunctions";
import { btJoinPrompt } from "../../../btFunctions.prompt";

const MUSIC_POEM_SCHEMA: HelixAISchemaOptions = {
  name: "bt_music_poem",
  description: "A lyric or poem split into labelled sections.",
  properties: {
    title: { type: "string", description: "Title of the piece." },
    sections: {
      type: "array",
      description: "Labelled sections or stanzas.",
      items: {
        type: "object",
        description: "One section.",
        properties: {
          label: { type: "string", description: "Section label, e.g. Verse 1." },
          content: { type: "string", description: "The section text." },
        },
      },
    },
    changeNotes: {
      type: "string",
      description: "Notes about changes or creative choices.",
    },
  },
};

export async function btRunMusicPoem(
  input: BTMusicPoemInput,
  context?: BTRunContext,
): Promise<BTMusicPoemOutput> {
  if (!input.theme.trim() && !input.existing.trim()) {
    throw new Error("Provide a theme or existing text.");
  }

  try {
    const rawTargets = btMusicLengthTargets(input);
    const targets = {
      words: btClamp(rawTargets.words, 20, BT_LIMITS.customWordTarget),
      sentencesPerSection: btClamp(rawTargets.sentencesPerSection, 1, 20),
      sectionCount: btClamp(rawTargets.sectionCount, 1, BT_LIMITS.musicPoemSections),
    };

    const { system, user } = btBuildPrompt({
      baseSystem: BT_MUSIC_POEM_SYSTEM,
      template: BT_MUSIC_POEM_TEMPLATE,
      input: {
        mode: input.mode,
        kind: input.kind,
        style: input.style,
        theme: input.theme,
        constraints: input.constraints,
      },
      context,
      extraBlock: btJoinPrompt(
        btMusicLengthBlock(targets),
        input.existing.trim() ? `## Existing Text\n\n${input.existing}` : undefined,
      ),
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: MUSIC_POEM_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: 4000,
    });

    return {
      title: typeof result.title === "string" ? result.title : "Untitled",
      sections: Array.isArray(result.sections)
        ? (result.sections as Array<Record<string, unknown>>)
            .filter((section) => section && typeof section === "object")
            .map((section, index) => ({
              label:
                typeof section.label === "string"
                  ? section.label
                  : `Section ${index + 1}`,
              content:
                typeof section.content === "string" ? section.content : "",
            }))
        : [],
      changeNotes:
        typeof result.changeNotes === "string" ? result.changeNotes : "",
    };
  } catch (error) {
    throw btNormalizeToolError("music-poem", error);
  }
}
