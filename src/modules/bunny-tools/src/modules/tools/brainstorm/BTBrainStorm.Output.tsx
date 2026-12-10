"use client";

// BTBrainStorm.Output.tsx — custom live-result renderer for clustered ideation.
// `BTSavedOutputView` reuses it for saved runs.

import { Sparkles, FlaskConical, Lightbulb } from "lucide-react";
import type { BTBrainStormOutput } from "./BTBrainStorm.Prompt";

export interface BTBrainStormOutputViewProps {
  output: BTBrainStormOutput;
}

export function BTBrainStormOutputView({
  output,
}: BTBrainStormOutputViewProps) {
  return (
    <div className="flex flex-col gap-5">
      {output.themeClusters.length > 0 && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {output.themeClusters.map((cluster, clusterIndex) => (
            <div
              key={`${cluster.theme}-${clusterIndex}`}
              className="rounded-xl border border-[#ece2d0] bg-white p-4"
            >
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[#2a2118]">
                <Lightbulb className="h-4 w-4 text-amber-500" />
                {cluster.theme}
              </h3>
              <ul className="mt-2 flex flex-col gap-2">
                {cluster.ideas.map((idea, ideaIndex) => (
                  <li
                    key={`${idea.idea}-${ideaIndex}`}
                    className="rounded-lg bg-[#fbf7ef] p-2"
                  >
                    <p className="text-sm font-medium text-[#2a2118]">
                      {idea.idea}
                    </p>
                    {idea.rationale && (
                      <p className="mt-0.5 text-xs text-[#8a7960]">
                        {idea.rationale}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {output.wildcards.length > 0 && (
        <div>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#2a2118]">
            <Sparkles className="h-4 w-4 text-fuchsia-500" />
            Wildcards
          </h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {output.wildcards.map((wildcard, index) => (
              <div
                key={`${wildcard.idea}-${index}`}
                className="rounded-xl border border-fuchsia-200 bg-fuchsia-50/60 p-3"
              >
                <p className="text-sm font-medium text-[#2a2118]">
                  {wildcard.idea}
                </p>
                {wildcard.whyItMightWork && (
                  <p className="mt-1 text-xs text-[#7a4b6e]">
                    <span className="font-semibold">Why it might work: </span>
                    {wildcard.whyItMightWork}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {output.nextExperiments.length > 0 && (
        <div>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#2a2118]">
            <FlaskConical className="h-4 w-4 text-emerald-500" />
            Next experiments
          </h3>
          <div className="flex flex-col gap-2">
            {output.nextExperiments.map((experiment, index) => (
              <div
                key={`${experiment.experiment}-${index}`}
                className="flex items-start justify-between gap-3 rounded-xl border border-[#ece2d0] bg-white p-3"
              >
                <p className="text-sm text-[#2a2118]">
                  {experiment.experiment}
                </p>
                {experiment.successMetric && (
                  <span className="flex-shrink-0 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700">
                    {experiment.successMetric}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default BTBrainStormOutputView;
