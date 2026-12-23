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
  // Frequent directory and framework terms should contribute less than
  // distinctive domain words. Use document frequency from this plan alone.
  const candidates = plan.filter(file => file.path !== target.path).map(file => ({
    file, path: tokens(file.path), description: tokens(file.description),
  }));
  const frequencies = new Map<string, number>();
  for (const candidate of candidates) {
    for (const term of new Set([...candidate.path, ...candidate.description])) {
      frequencies.set(term, (frequencies.get(term) ?? 0) + 1);
    }
  }
  const overlap = (words: Set<string>) => [...words].reduce((sum, term) => {
    if (!terms.has(term)) return sum;
    return sum + Math.log((1 + candidates.length) / (0.5 + (frequencies.get(term) ?? 0)));
  }, 0);
  const ranked = candidates.map(({ file, path, description }) => ({
    file, score: 3 * overlap(path) + overlap(description),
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
