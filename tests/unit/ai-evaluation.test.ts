import { generationUsage } from "@/lib/generation-usage";
import { performance } from "node:perf_hooks";
import { describe, expect, it } from "vitest";
import { checkPlanFiles, retrievePlanContext } from "@/lib/plan-context-retrieval";
import { fixtures } from "../fixtures/plan-retrieval";

describe("file context retrieval", () => {
  it("measures one hand-labeled dependency for each target, against first three alternatives", () => {
    const queries = fixtures.flatMap(rows => {
      const labels = rows.map(line => line.split("|"));
      const plan = checkPlanFiles(labels.map(([path, description]) => ({ path, description })));
      return plan.map((target, i) => ({ plan, target, reference: labels[i][2] }));
    });
    let hits = 0, pathOnly = 0, baseline = 0, chars = 0, possible = 0;
    const misses: string[] = [];
    const timings: number[] = [];
    for (const { plan, target, reference } of queries) {
      const others = plan.filter(file => file.path !== target.path);
      expect(others.some(file => file.path === reference)).toBe(true);
      const result = retrievePlanContext(target, plan);
      const withoutDescriptions = plan.map(file => ({ path: file.path, description: "" }));
      if (retrievePlanContext({ path: target.path, description: "" }, withoutDescriptions)
        .some(file => file.path === reference)) pathOnly++;
      expect(result).toEqual(retrievePlanContext(target, [...plan].reverse()));
      expect(result.length).toBeLessThanOrEqual(3);
      if (result.some(file => file.path === reference)) hits++;
      else misses.push(target.path);
      if (others.slice(0, 3).some(file => file.path === reference)) baseline++;
      chars += result.reduce((sum, file) => sum + file.description.length, 0);
      possible += others.reduce((sum, file) => sum + file.description.length, 0);
    }
    // Timings cover only local selection, independently of the quality assertions.
    for (let pass = 0; pass < 20; pass++) {
      for (const { target, plan } of queries) {
        const start = performance.now();
        retrievePlanContext(target, plan);
        timings.push(performance.now() - start);
      }
    }
    const p95 = timings.sort((a, b) => a - b)[Math.ceil(timings.length * 0.95) - 1];
    console.log("PLAN_CONTEXT_EVAL", JSON.stringify({
      queries: queries.length, hits, pathOnly, firstThreeHits: baseline, misses,
      hitRateAt3: hits / queries.length, firstThreeRate: baseline / queries.length,
      descriptionChars: chars, allOtherDescriptionChars: possible, retrievalP95Ms: +p95.toFixed(4),
      timedCalls: timings.length, modelCalls: 0
    }));
    expect(new Set(queries.map(query => query.target.path)).size).toBe(60);
    expect(hits).toBeGreaterThan(baseline);
  });

  it("excludes the target, unrelated files and descriptions beyond the budget", () => {
    const target = { path: "orders/newOrder.ts", description: "submit checkout" };
    const related = { path: "order.ts", description: "cart" };
    const others = [target, { path: "foo.ts", description: "unrelated" }, related,
      { path: "orders/oversize.ts", description: "checkout ".repeat(200) }];
    expect(retrievePlanContext(target, others)).toEqual([related]);
    expect(retrievePlanContext(target, others, 10)).toEqual([]);
  });

  it.each([null, [], [null], [{}], [{ path: "x.py" }], [{ path: 42, description: "wrong" }]].map(input => ({ input })))
    ("rejects malformed output %#", ({ input }) => expect(() => checkPlanFiles(input)).toThrow());
  it.each(["/root.ts", "../escape.ts", "a/../b", "x//y", "a\\b", "C:/x", "  "])
    ("rejects invalid file plans %#", path => {
      expect(() => checkPlanFiles([{ path, description: "invalid entry" }])).toThrow();
    });
  it("rejects case-ambiguous names before dispatch", () => {
    const files = ["Main.py", "main.py"].map(path => ({ path, description: "entry" }));
    expect(() => checkPlanFiles(files)).toThrow(/duplicate/);
  });
});

describe("usage estimates", () => {
  it("does not silently turn missing usage or prices into zero cost", () => {
    const usage = generationUsage({ gemini: { input: 1, output: 2 } });
    usage.record("gemini", 10, 20);
    usage.record("groq", 5, 5);
    expect(usage.headers()["X-AI-Input-Tokens"]).toBe("15");
    expect(usage.headers()["X-AI-Estimated-USD"]).toBeUndefined();
    usage.record("groq");
    expect(usage.headers()).toEqual({ "X-AI-Requests": "3" });
  });
  it("uses each provider's rate and keeps requests independent", () => {
    const usage = generationUsage({ gemini: { input: 1, output: 2 }, groq: { input: 2, output: 4 } });
    usage.record("gemini", 10, 20);
    usage.record("groq", 10, 20);
    expect(usage.headers()["X-AI-Estimated-USD"]).toBe("0.00015000");
    expect(generationUsage({}).headers()).toEqual({ "X-AI-Requests": "0" });
  });
});
