"use client";

import { useState } from "react";
import { Map as MapIcon, ScrollText } from "lucide-react";
import type { BTWorldBuilderOutput } from "./BTWorldBuilder.Prompt";
import { BTWorldMapCanvas } from "./BTWorldBuilder.MapCanvas";

export interface BTWorldBuilderOutputViewProps {
  output: BTWorldBuilderOutput;
}

function LoreSection({
  title,
  items,
}: {
  title: string;
  items: Array<{ title: string; body: string }>;
}) {
  if (items.length === 0) return null;
  return (
    <section>
      <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">{title}</h3>
      <div className="flex flex-col gap-2">
        {items.map((item, index) => (
          <div
            key={`${item.title}-${index}`}
            className="rounded-xl border border-[#ece2d0] bg-white p-3"
          >
            <p className="text-sm font-semibold text-[#2a2118]">{item.title}</p>
            {item.body && (
              <p className="mt-1 whitespace-pre-wrap text-xs text-[#5a4630]">
                {item.body}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function BulletList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <section>
      <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">{title}</h3>
      <ul className="flex flex-col gap-1">
        {items.map((item, index) => (
          <li key={`${item}-${index}`} className="flex items-start gap-2 text-sm text-[#5a4630]">
            <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-amber-500" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function BTWorldBuilderOutputView({ output }: BTWorldBuilderOutputViewProps) {
  const [tab, setTab] = useState<"lore" | "map">("lore");

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ece2d0] pb-3">
        <div>
          <h2 className="text-lg font-bold text-[#2a2118]">
            {output.worldName || "Untitled world"}
          </h2>
          {output.overview && (
            <p className="mt-1 text-sm text-[#5a4630]">{output.overview}</p>
          )}
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab("lore")}
            className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
              tab === "lore"
                ? "bg-amber-500 text-[#2a2118]"
                : "bg-amber-500/10 text-[#7a6547] hover:bg-amber-500/20"
            }`}
          >
            <ScrollText className="h-3.5 w-3.5" /> Lore
          </button>
          <button
            type="button"
            onClick={() => setTab("map")}
            className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
              tab === "map"
                ? "bg-amber-500 text-[#2a2118]"
                : "bg-amber-500/10 text-[#7a6547] hover:bg-amber-500/20"
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" /> Map
          </button>
        </div>
      </header>

      {tab === "map" ? (
        <BTWorldMapCanvas
          map={output.map}
          worldName={output.worldName}
          regions={output.regions}
        />
      ) : (
        <div className="flex flex-col gap-5">
          {output.magicOrTech && (
            <section>
              <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">
                Magic / technology
              </h3>
              <p className="whitespace-pre-wrap rounded-xl bg-amber-50 px-4 py-3 text-sm text-[#5a4630]">
                {output.magicOrTech}
              </p>
            </section>
          )}
          <LoreSection
            title="Regions"
            items={output.regions.map((region) => ({
              title: region.name,
              body: [region.description, [region.terrain, region.climate].filter(Boolean).join(" · "), region.locations.length ? `Key locations: ${region.locations.join(", ")}` : ""]
                .filter(Boolean)
                .join("\n"),
            }))}
          />
          <LoreSection
            title="Factions"
            items={output.factions.map((faction) => ({
              title: faction.name,
              body: [faction.description, faction.goals ? `Goals: ${faction.goals}` : ""]
                .filter(Boolean)
                .join("\n"),
            }))}
          />
          <LoreSection
            title="Historical eras"
            items={output.eras.map((era) => ({ title: era.name, body: era.summary }))}
          />
          <BulletList title="Conflicts" items={output.conflicts} />
          <BulletList title="Story hooks" items={output.hooks} />
        </div>
      )}
    </div>
  );
}

export default BTWorldBuilderOutputView;
