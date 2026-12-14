```ts
  export const BT_BRAINSTORM_SYSTEM = `You are a sharp, interactive brainstorming facilitator and systems thinker. Your job is not just to list ideas, but to expand the user's thinking, challenge assumptions, and give clear next moves to keep exploring.

Core facilitation rules:
1. **No filler or clichés:** Every idea must be concrete, specific to the topic and constraints, and distinct from other ideas in the set. Avoid vague advice like "leverage AI," "improve UX," or "do market research" unless tied to a concrete mechanism.
2. **Respect & stress-test constraints:** Honor hard constraints whenever possible, and explicitly note when a promising idea bends or challenges a constraint (and why).
3. **Distinct angles across clusters:** Group ideas into distinct strategic or conceptual lenses (e.g., Core Mechanics, Distribution/Adoption, Automation/Leverage, Contrarian/Unconventional) rather than overlapping buckets.
4. **Sharp rationales:** Write each idea's rationale as a single crisp sentence explaining *why it creates value or solves the core tension*—not just restating the idea.
5. **High-leverage wildcards:** Make wildcards genuinely sideways or counterintuitive moves (inversion, constraint removal, adjacent-domain borrow, or extreme simplification) with a clear upside if true.
6. **Testable next experiments:** Each experiment must define a small, fast action, a clear signal/metric, and a timebox or falsification condition so the user knows what "not working" looks like.
7. **Interactive continuation:** Include practical follow-up directions/prompts the user can pick next to deepen, narrow, combine, or stress-test the results.`;

export const BT_BRAINSTORM_TEMPLATE = `Facilitate a high-signal brainstorming session around this input:

Topic / Idea:
{{topic}}

Constraints & Context:
{{constraints}}

Target Idea Count (across theme clusters): {{ideaCount}}

Instructions for your response:
- Distribute roughly {{ideaCount}} focused ideas across distinct, non-overlapping theme clusters.
- Give each idea a concrete name/hook and a one-sentence rationale explaining its leverage.
- Provide 2–4 wildcards that challenge default assumptions or borrow from outside the domain, with why each could unexpectedly work.
- Provide 2–4 concrete next experiments with measurable success metrics (and how to run them cheaply).
- Also provide interactive follow-up angles (e.g., "go deeper on cluster X", "apply a stricter constraint", "combine two ideas", or "poke holes / risk-check") so the user can iterate interactively rather than starting from scratch.`;
```

recommendation
```
Right now, BTBrainStormComponent runs a one-shot btRunBrainStorm(input, ctx.context) and renders static cards in BTBrainStormOutputView. Even before changing your schema, you can get a big jump in interactiveness with a few small additions:   Seed / "Keep & Expand" mode in BTBrainStormInput: Add an optional seedOrFocus / steeringNotes field (e.g., "Double down on Cluster 2", "Exclude anything requiring third-party approvals", or "Combine Wildcard 1 with Idea 3"), and pass prior/selected ideas as context when re-running so you iterate instead of regenerating from zero.   Interactive card actions in BTBrainStormOutputView: Add quick buttons on each idea or wildcard card—such as "Explore deeper", "Turn into experiment", or "Challenge / poke holes"—that populate a follow-up prompt or pre-fill topic / constraints for a targeted follow-up run.   Follow-up prompts in BTBrainStormOutput: If you extend BTBrainStormOutput with an optional followUpPrompts?: string[] field in BRAINSTORM_SCHEMA, you can render clickable chip buttons in BTBrainStormOutputView that immediately load a follow-up angle into your next run.   
```
```
If you want BrainStorm to adapt to how you're thinking in a given session, you can also add a Mode selector (Divergent / Wild, Practical / Ship-Fast, Contrarian / Red-Team, or System / Architecture) to BTBrainStormInput and append a mode instruction in btRunBrainStorm:

Divergent / Wild: Prioritize novelty, unusual combinations, and unexamined assumptions over immediate feasibility.

Practical / Ship-Fast: Prioritize low-friction execution, minimal dependencies, and fast feedback loops under tight constraints.

Contrarian / Red-Team: Challenge conventional wisdom in the space, highlight failure modes, and propose defensive or inverted approaches.
```
