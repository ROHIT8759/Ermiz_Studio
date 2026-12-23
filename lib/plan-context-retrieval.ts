export type PlannedFile = { path: string; description: string };

const STOP = new Set("a an and are as at be by code data for from in into is of on or project the to with its this that".split(" "));
const tokens = (value: string) => value.toLowerCase().replace(/([a-z])([A-Z])/g, "$1 $2").split(/[^a-z0-9]+/).filter((word) => word.length > 1 && !STOP.has(word));

/** Rank planned files by lexical overlap with the target path and responsibility. */
export function retrievePlanContext(target: PlannedFile, plan: PlannedFile[], maxChars = 6000, maxFiles = 8): PlannedFile[] {
  const targetTerms = new Set(tokens(`${target.path.replace(/[/.]/g, " ")} ${target.description}`));
  const ranked = plan.filter((file) => file.path !== target.path).map((file, index) => {
    const pathTerms = tokens(file.path.replace(/[/.]/g, " "));
    const descTerms = tokens(file.description);
    const score = pathTerms.reduce((sum, term) => sum + (targetTerms.has(term) ? 3 : 0), 0)
      + descTerms.reduce((sum, term) => sum + (targetTerms.has(term) ? 1 : 0), 0);
    return { file, score, index };
  }).sort((a, b) => b.score - a.score || a.index - b.index);
  const selected: PlannedFile[] = [];
  let used = 0;
  for (const item of ranked) {
    if (selected.length >= maxFiles) break;
    const size = item.file.path.length + item.file.description.length + 4;
    if (used + size > maxChars) continue;
    selected.push(item.file);
    used += size;
  }
  return selected;
}
