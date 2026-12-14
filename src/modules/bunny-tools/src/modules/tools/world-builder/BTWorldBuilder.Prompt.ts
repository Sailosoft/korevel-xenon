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
}

export interface BTWorldMap {
  width: number;
  height: number;
  regions: BTWorldMapRegion[];
  markers: BTWorldMapMarker[];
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

export const BT_WORLD_BUILDER_SYSTEM = `You are a worldbuilding designer. Create coherent, evocative worlds with concrete details instead of generic fantasy filler. Geography, culture, factions, history, and conflicts should reinforce each other. For maps, output simple polygons and points normalized to a 0-1000 coordinate space where (0,0) is top-left. Place regions so they roughly tile the map without heavy overlap, and place markers inside their region. Labels must be short and readable.`;

export const BT_WORLD_BUILDER_TEMPLATE = `Build a world and lore bible.

World seed / name: {{seed}}
Genre: {{genre}}
Tone: {{tone}}
Scope: {{scope}}
Focus areas: {{focus}}
Constraints / notes: {{constraints}}

Return an overview, regions with terrain/climate/key locations, factions, historical eras, magic/technology rules, conflicts, story hooks, and a simple map model with named regions (polygons) and labeled markers. Normalize all map coordinates to 0-1000.`;
