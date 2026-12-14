"use client";

import type { BTConversationBuilderOutput } from "./BTConversationBuilder.Prompt";

const SPEAKER_TONES = [
  "ml-auto bg-amber-500/15 text-[#4a3720]",
  "mr-auto bg-[#fbf7ef] text-[#3a2f22]",
  "ml-auto bg-sky-100/70 text-sky-900",
  "mr-auto bg-emerald-50 text-emerald-900",
];

export interface BTConversationBuilderOutputViewProps {
  output: BTConversationBuilderOutput;
}

export function BTConversationBuilderOutputView({
  output,
}: BTConversationBuilderOutputViewProps) {
  const speakerIndex = new Map(
    output.participants.map((participant, index) => [participant.name, index]),
  );

  return (
    <div className="flex flex-col gap-4">
      {output.participants.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">Participants</h3>
          <div className="flex flex-wrap gap-1.5">
            {output.participants.map((participant, index) => (
              <span
                key={`${participant.name}-${index}`}
                className={`rounded-full px-2.5 py-1 text-xs ${SPEAKER_TONES[index % SPEAKER_TONES.length]}`}
                title={participant.description}
              >
                <span className="font-semibold">{participant.name}</span>
                {participant.role ? ` · ${participant.role}` : ""}
              </span>
            ))}
          </div>
        </section>
      )}

      {output.messages.length > 0 && (
        <section className="flex flex-col gap-2">
          {output.messages.map((message, index) => {
            const color =
              SPEAKER_TONES[(speakerIndex.get(message.speaker) ?? index) % SPEAKER_TONES.length];
            return (
              <div
                key={`${message.speaker}-${index}`}
                className={`max-w-[88%] rounded-2xl px-3 py-2 text-sm ${color}`}
              >
                <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-wide opacity-70">
                  {message.speaker}
                  {message.intent ? ` · ${message.intent}` : ""}
                </p>
                <p className="whitespace-pre-wrap">{message.text}</p>
              </div>
            );
          })}
        </section>
      )}

      {output.summary && (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-[#5a4630]">
          <span className="font-semibold">Summary: </span>
          {output.summary}
        </p>
      )}

      {output.keyMoments.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">Key moments</h3>
          <ul className="flex flex-col gap-1">
            {output.keyMoments.map((item, index) => (
              <li key={`${item}-${index}`} className="flex items-start gap-2 text-xs text-[#5a4630]">
                <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-amber-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default BTConversationBuilderOutputView;
