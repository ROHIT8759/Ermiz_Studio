type Provider = "gemini" | "groq";
type Rate = { input: number; output: number };
type Rates = Partial<Record<Provider, Rate>>;
export type RecordUsage = (provider: Provider, input?: number, output?: number) => void;

function rate(prefix: string): Rate | undefined {
  const read = (side: string) => {
    const raw = process.env[prefix + "_" + side + "_USD_PER_MILLION"]?.trim();
    return raw && Number.isFinite(Number(raw)) && Number(raw) >= 0 ? Number(raw) : undefined;
  };
  const input = read("INPUT");
  const output = read("OUTPUT");
  return input === undefined || output === undefined ? undefined : { input, output };
}

// Keep usage local to a single request, including mixed-provider completions.
export function generationUsage(rates: Rates = { gemini: rate("GEMINI"), groq: rate("GROQ") }) {
  let input = 0;
  let output = 0;
  let cost = 0;
  let count = 0;
  let complete = true;
  let priced = true;
  const record: RecordUsage = (provider, prompt, completion) => {
    count++;
    if (prompt === undefined || completion === undefined || !Number.isSafeInteger(prompt) ||
        !Number.isSafeInteger(completion) || prompt < 0 || completion < 0) {
      complete = false;
      return;
    }
    input += prompt;
    output += completion;
    const price = rates[provider];
    if (!price) priced = false;
    else cost += (prompt * price.input + completion * price.output) / 1_000_000;
  };
  function headers(): Record<string, string> {
    const result: Record<string, string> = { "X-AI-Requests": String(count) };
    if (count && complete) {
      result["X-AI-Input-Tokens"] = String(input);
      result["X-AI-Output-Tokens"] = String(output);
      if (priced && Number.isFinite(cost)) result["X-AI-Estimated-USD"] = cost.toFixed(8);
    }
    return result;
  }
  return { record, headers };
}
