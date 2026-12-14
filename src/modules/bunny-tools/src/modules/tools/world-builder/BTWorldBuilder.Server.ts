"use server";

import { btGenerateStructured } from "../../generation/BTGeneration.Server";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTRunContext } from "../../../types/BTTypes";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";
import {
  BT_WORLD_BUILDER_SYSTEM,
  BT_WORLD_BUILDER_TEMPLATE,
  type BTWorldBuilderInput,
  type BTWorldBuilderOutput,
  type BTWorldMapPoint,
} from "./BTWorldBuilder.Prompt";
import { BT_LIMITS, btClamp } from "../../../btFunctions";

const stringArray = (description: string) => ({
  type: "array" as const,
  description,
  items: { type: "string" as const, description: "A single item." },
});

const WORLD_SCHEMA: HelixAISchemaOptions = {
  name: "bt_world_builder",
  description: "A complete world/lore bible with a simple labeled map model.",
  properties: {
    worldName: { type: "string", description: "World name." },
    overview: { type: "string", description: "High-level world overview." },
    regions: {
      type: "array",
      description: "Regions of the world.",
      items: {
        type: "object",
        description: "One region.",
        properties: {
          name: { type: "string", description: "Region name." },
          description: { type: "string", description: "Region description." },
          terrain: { type: "string", description: "Terrain type." },
          climate: { type: "string", description: "Climate." },
          locations: stringArray("Key locations in the region."),
        },
      },
    },
    factions: {
      type: "array",
      description: "Factions and powers.",
      items: {
        type: "object",
        description: "One faction.",
        properties: {
          name: { type: "string", description: "Faction name." },
          description: { type: "string", description: "Faction description." },
          goals: { type: "string", description: "Faction goals." },
        },
      },
    },
    eras: {
      type: "array",
      description: "Historical eras.",
      items: {
        type: "object",
        description: "One era.",
        properties: {
          name: { type: "string", description: "Era name." },
          summary: { type: "string", description: "What happened in the era." },
        },
      },
    },
    magicOrTech: { type: "string", description: "Magic or technology rules." },
    conflicts: stringArray("Active conflicts and tensions."),
    hooks: stringArray("Story hooks and adventure seeds."),
    map: {
      type: "object",
      description: "Map model in 0-1000 coordinates.",
      properties: {
        regions: {
          type: "array",
          description: "Map regions as polygons.",
          items: {
            type: "object",
            description: "A map region polygon.",
            properties: {
              id: { type: "string", description: "Short unique id." },
              name: { type: "string", description: "Region name." },
              terrain: { type: "string", description: "Terrain." },
              color: {
                type: "string",
                description: "Optional hex color like #88aa66.",
              },
              polygon: {
                type: "array",
                description: "Polygon vertices in order (3+ points, 0-1000).",
                items: {
                  type: "object",
                  description: "A vertex.",
                  properties: {
                    x: { type: "number", description: "X coordinate 0-1000." },
                    y: { type: "number", description: "Y coordinate 0-1000." },
                  },
                },
              },
            },
          },
        },
        markers: {
          type: "array",
          description: "Labeled places/markers on the map.",
          items: {
            type: "object",
            description: "A map marker.",
            properties: {
              id: { type: "string", description: "Short unique id." },
              label: { type: "string", description: "Marker label." },
              kind: {
                type: "string",
                description: "Kind: city, town, ruin, landmark, port, etc.",
              },
              x: { type: "number", description: "X coordinate 0-1000." },
              y: { type: "number", description: "Y coordinate 0-1000." },
            },
          },
        },
      },
    },
  },
};

function toText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function toArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter((item) => item.length > 0)
    : [];
}

function toPoints(value: unknown): BTWorldMapPoint[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    .map((item) => ({
      x: btClamp(Number(item.x) || 0, 0, 1000),
      y: btClamp(Number(item.y) || 0, 0, 1000),
    }))
    .slice(0, 40);
}

export async function btRunWorldBuilder(
  input: BTWorldBuilderInput,
  context?: BTRunContext,
): Promise<BTWorldBuilderOutput> {
  if (!input.seed.trim() && !input.genre.trim()) {
    throw new Error("Provide a world seed or genre.");
  }

  try {
    const { system, user } = btBuildPrompt({
      baseSystem: BT_WORLD_BUILDER_SYSTEM,
      template: BT_WORLD_BUILDER_TEMPLATE,
      input: {
        seed: input.seed,
        genre: input.genre,
        tone: input.tone,
        scope: input.scope,
        focus: input.focus,
        constraints: input.constraints,
      },
      context,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: WORLD_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: 8000,
    });

    const regions = Array.isArray(result.regions)
      ? (result.regions as Array<Record<string, unknown>>)
          .filter((item) => item && typeof item === "object")
          .map((item) => ({
            name: toText(item.name) || "Region",
            description: toText(item.description),
            terrain: toText(item.terrain),
            climate: toText(item.climate),
            locations: toArray(item.locations),
          }))
          .slice(0, BT_LIMITS.worldRegions)
      : [];

    const rawMap =
      result.map && typeof result.map === "object"
        ? (result.map as Record<string, unknown>)
        : {};
    const mapRegions = Array.isArray(rawMap.regions)
      ? (rawMap.regions as Array<Record<string, unknown>>)
          .filter((item) => item && typeof item === "object")
          .map((item, index) => ({
            id: toText(item.id) || `region-${index + 1}`,
            name: toText(item.name) || regions[index]?.name || `Region ${index + 1}`,
            terrain: toText(item.terrain) || undefined,
            color: /^#[0-9a-f]{6}$/i.test(toText(item.color)) ? toText(item.color) : undefined,
            polygon: toPoints(item.polygon),
          }))
          .filter((item) => item.polygon.length >= 3)
          .slice(0, BT_LIMITS.worldRegions)
      : [];

    const markers = Array.isArray(rawMap.markers)
      ? (rawMap.markers as Array<Record<string, unknown>>)
          .filter((item) => item && typeof item === "object")
          .map((item, index) => ({
            id: toText(item.id) || `marker-${index + 1}`,
            label: toText(item.label) || `Place ${index + 1}`,
            kind: toText(item.kind) || "landmark",
            x: btClamp(Number(item.x) || 0, 0, 1000),
            y: btClamp(Number(item.y) || 0, 0, 1000),
          }))
          .slice(0, BT_LIMITS.worldMarkers)
      : [];

    return {
      worldName: toText(result.worldName) || input.seed.trim() || "Untitled world",
      overview: toText(result.overview),
      regions,
      factions: Array.isArray(result.factions)
        ? (result.factions as Array<Record<string, unknown>>)
            .filter((item) => item && typeof item === "object")
            .map((item) => ({
              name: toText(item.name) || "Faction",
              description: toText(item.description),
              goals: toText(item.goals),
            }))
            .slice(0, 20)
        : [],
      eras: Array.isArray(result.eras)
        ? (result.eras as Array<Record<string, unknown>>)
            .filter((item) => item && typeof item === "object")
            .map((item) => ({
              name: toText(item.name) || "Era",
              summary: toText(item.summary),
            }))
            .slice(0, 20)
        : [],
      magicOrTech: toText(result.magicOrTech),
      conflicts: toArray(result.conflicts).slice(0, 20),
      hooks: toArray(result.hooks).slice(0, 20),
      map: {
        width: 1000,
        height: 700,
        regions: mapRegions,
        markers,
      },
    };
  } catch (error) {
    throw btNormalizeToolError("world-builder", error);
  }
}
