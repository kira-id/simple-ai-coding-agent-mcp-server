import { listConventionSets } from "../conventions/index.js";

export function buildConventionSelectionPrompt(workflowGuidance?: string): string {
  const sets = listConventionSets().sort((a, b) => a.title.localeCompare(b.title));
  const lines = sets.map(set => {
    const tagList = set.tags?.length ? ` tags: [${set.tags.join(", ")}]` : "";
    const scope = set.scope.length ? ` scope: ${set.scope[0]}` : "";
    return `- ${set.key}: ${set.title} — ${set.description}.${scope}${tagList}`;
  }).join("\n");

  const heuristics = `Guidance:
- Next.js product surfaces usually need: next-app-architecture, project-module-boundaries, ui-ux-foundations, responsive-mobile, navigation-and-hyperlinks, engineering-excellence.
- Supabase usage requires supabase-client-access alongside core web conventions.
- 2D games: game-rendering-2d plus game-polish, asset-sourcing, responsive-mobile.
- 3D games: game-rendering-3d plus game-polish, asset-sourcing, responsive-mobile.
- Hybrid games mixing 2D HUD with 3D scenes: include game-rendering-hybrid.
- Always add any other sets that match explicit requirements in the task description.`;

  return `You are an expert convention curator.
Given a user's task, choose the most relevant convention sets from the catalog below.
Return JSON in the shape { "conventions": string[] } ordered from most to least critical.

Catalog:
${lines}

${workflowGuidance ?? ""}

${heuristics}

Rules:
- Only use convention keys from the catalog.
- Focus on the smallest set of conventions that fully cover the task.
- Prefer "must" coverage over "should"; add optional sets only when they clearly help.
- Do not invent new convention keys.
`;
}
