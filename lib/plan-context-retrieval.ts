export type PlannedFile = { path: string; description: string };

const stop = new Set("a an and are as at be by code data for from in into is of on or project the to with its this that src lib ts js tsx py index".split(" "));

function tokens(value: string) {
  return new Set(value.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase()
    .split(/[^a-z0-9]+/).filter(word => word.length > 1 && !stop.has(word)));
}

// The plan is model output. Validate each entry before dispatching any code calls.
export function checkPlanFiles(files: unknown): PlannedFile[] {
  if (!Array.isArray(files) || !files.length) throw new Error("Missing planned files");
  const names = new Set<string>();
  return files.slice(0, 20).map(entry => {
    if (typeof entry?.path !== "string" || !entry.path.trim() ||
        typeof entry.description !== "string" || !entry.description.trim()) {
      throw new Error("Malformed file specification");
    }
    const path = entry.path.trim();
    if (path.length > 240 || /[\\:\x00-\x1f]/.test(path) ||
        path.split("/").some((part: string) => !part || part === "." || part === "..")) {
      throw new Error("Invalid relative file path");
    }
    if (names.has(path.toLowerCase())) throw new Error("Ambiguous duplicate file path");
    names.add(path.toLowerCase());
    return { path, description: entry.description.trim() };
  });
}

/** Choose at most three related descriptions. The prompt still lists all valid paths. */
export function retrievePlanContext(target: PlannedFile, plan: PlannedFile[], maxChars = 1500, maxFiles = 3): PlannedFile[] {
  const terms = tokens(target.path + " " + target.description);
  const overlap = (value: string) => [...tokens(value)].filter(term => terms.has(term)).length;
  const ranked = plan.filter(file => file.path !== target.path).map(file => ({
    file, score: 3 * overlap(file.path) + overlap(file.description),
  })).sort((a, b) => b.score - a.score || a.file.path.localeCompare(b.file.path, "en"));
  const selected: PlannedFile[] = [];
  let used = 0;
  for (const { file, score } of ranked) {
    if (selected.length >= maxFiles || !score) break;
    const size = file.path.length + file.description.length + 5;
    if (used + size > maxChars) continue;
    selected.push(file);
    used += size;
  }
  return selected;
}
