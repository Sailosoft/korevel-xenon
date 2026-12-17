// BTWorldBuilder.Prompt.ts — types + prompts for the WorldBuilder.

export interface BTWorldBuilderInput {
  seed: string;
  genre: string;
  tone: string;
  scope: string;
  focus: string;
  constraints: string;
}

export interface BTWorldRegion {
  name: string;
  description: string;
  terrain: string;
  climate: string;
  locations: string[];
}

export interface BTWorldFaction {
  name: string;
  description: string;
  goals: string;
}

export interface BTWorldEra {
  name: string;
  summary: string;
}

export interface BTWorldMapPoint {
  x: number;
  y: number;
}

export interface BTWorldMapRegion {
  id: string;
  name: string;
  terrain?: string;
  color?: string;
  polygon: BTWorldMapPoint[];
}

export interface BTWorldMapMarker {
  id: string;
  label: string;
  kind: string;
  x: number;
  y: number;
  regionId?: string;
}

export type BTWorldMapFeatureKind = "mountain" | "hills" | "river" | "forest";

export interface BTWorldMapFeature {
  id: string;
  kind: BTWorldMapFeatureKind;
  name?: string;
  points: BTWorldMapPoint[];
}

export interface BTWorldMap {
  width: number;
  height: number;
  regions: BTWorldMapRegion[];
  markers: BTWorldMapMarker[];
  features?: BTWorldMapFeature[];
}

export interface BTWorldBuilderOutput {
  worldName: string;
  overview: string;
  regions: BTWorldRegion[];
  factions: BTWorldFaction[];
  eras: BTWorldEra[];
  magicOrTech: string;
  conflicts: string[];
  hooks: string[];
  map: BTWorldMap;
}

export const BT_WORLD_BUILDER_SYSTEM = `You are a worldbuilding designer. Create coherent, evocative worlds with concrete details instead of generic fantasy filler. Geography, culture, factions, history, and conflicts should reinforce each other.

For maps, output polygons, polylines, and points normalized to a 0-1000 coordinate space where (0,0) is top-left. The map renderer builds the final coastline, region borders, and terrain relief from your map model, so focus on layout, names, and relative placement.
- Include one map.regions entry for every region in the lore, in the same order and with the same names. Give each a unique id, terrain, biome-appropriate hex color, and a rough polygon (4-12 points) placed in the right part of the map. Spread region polygons across the map; do not stack them in one corner.
- Include 1-3 map.markers in every region. Every marker must have a regionId matching a map.regions[].id. Use the region's key locations as marker labels so every region has named places. Never leave a region without markers. Keep labels short (about 22 characters or fewer).
- Terrain features are polylines with 6-16 points: mountain chains along highlands, separate hills and forests, and rivers flowing from highlands to the sea. Use the feature kinds "mountain", "hills", "river", and "forest". Always include a features array (it may be empty only if the scope has no terrain).`;

export const BT_WORLD_BUILDER_TEMPLATE = `Build a world and lore bible.

World seed / name: {{seed}}
Genre: {{genre}}
Tone: {{tone}}
Scope: {{scope}}
Focus areas: {{focus}}
Constraints / notes: {{constraints}}

Return an overview, regions with terrain/climate/key locations, factions, historical eras, magic/technology rules, conflicts, story hooks, and a regional map model with named land regions, labeled markers in every region, and terrain features (mountain chains, hills, rivers, forests). Normalize all map coordinates to 0-1000. Make it look like a hand-drawn regional map: one connected landmass with a natural coastline, contiguous regions, and rugged highland terrain.`;
