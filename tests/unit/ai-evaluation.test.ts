import { performance } from "node:perf_hooks";
import { describe, expect, it } from "vitest";
import { retrievePlanContext, type PlannedFile } from "@/lib/plan-context-retrieval";

type Query = { target: PlannedFile; plan: PlannedFile[]; relevant: string[] };
const scenarios: Array<{ area: string; target: string; responsibility: string; relevant: Array<[string, string]>; distractors: Array<[string, string]> }> = [
  { area: "billing", target: "src/billing/refunds.ts", responsibility: "refund payment and restore customer balance", relevant: [["src/billing/payments.ts", "capture and retrieve payment transactions"], ["src/billing/ledger.ts", "record refund credits in customer account ledger"]], distractors: [["src/auth/session.ts", "validate login session"], ["src/catalog/products.ts", "list product inventory"], ["src/notify/email.ts", "send account emails"], ["src/search/index.ts", "search product catalog"], ["src/admin/users.ts", "manage staff accounts"], ["src/reporting/sales.ts", "summarize daily sales"], ["src/shipping/labels.ts", "create parcel labels"], ["src/config/env.ts", "load service configuration"]] },
  { area: "health", target: "app/api/appointments/route.ts", responsibility: "schedule patient appointments and check clinician availability", relevant: [["lib/calendar/availability.ts", "find open clinician appointment slots"], ["lib/patients/records.ts", "load patient identity and care records"]], distractors: [["lib/billing/invoices.ts", "calculate clinic invoices"], ["lib/auth/tokens.ts", "verify access tokens"], ["components/dashboard.tsx", "render clinic overview"], ["lib/mail/reminders.ts", "send appointment reminders"], ["lib/reports/metrics.ts", "aggregate clinic usage"], ["lib/storage/uploads.ts", "store medical attachments"], ["lib/search/providers.ts", "find clinician profiles"], ["lib/config/flags.ts", "read feature flags"]] },
  { area: "commerce", target: "src/orders/checkout.ts", responsibility: "validate cart and place customer order", relevant: [["src/cart/pricing.ts", "calculate cart totals discounts and tax"], ["src/inventory/reservations.ts", "reserve stock for order items"]], distractors: [["src/accounts/profile.ts", "update customer profile"], ["src/reviews/moderation.ts", "moderate product reviews"], ["src/email/templates.ts", "render transactional email"], ["src/analytics/events.ts", "track web analytics"], ["src/search/facets.ts", "filter product search"], ["src/admin/roles.ts", "manage administrator roles"], ["src/shipping/tracking.ts", "track parcel delivery"], ["src/coupons/import.ts", "import coupon codes"]] },
  { area: "education", target: "server/lessons/progress.ts", responsibility: "save learner lesson completion and resume position", relevant: [["server/courses/lessons.ts", "load lesson content and course sequence"], ["server/users/learner-profile.ts", "persist learner preferences and progress" ]], distractors: [["server/billing/plans.ts", "manage subscription plans"], ["server/forum/posts.ts", "publish discussion posts"], ["server/mail/digest.ts", "send weekly digest"], ["server/media/transcode.ts", "convert uploaded videos"], ["server/search/courses.ts", "search course catalog"], ["server/admin/audit.ts", "record administrator actions"], ["server/metrics/usage.ts", "aggregate platform usage"], ["server/auth/oauth.ts", "authenticate external accounts"]] },
  { area: "travel", target: "api/bookings/cancel.ts", responsibility: "cancel a reservation and calculate refund eligibility", relevant: [["api/bookings/reservations.ts", "create and retrieve trip reservations"], ["api/payments/refunds.ts", "refund eligible reservation payments"]], distractors: [["api/flights/search.ts", "search available flights"], ["api/hotels/reviews.ts", "submit hotel reviews"], ["api/users/preferences.ts", "save traveler preferences"], ["api/alerts/weather.ts", "send severe weather alerts"], ["api/admin/regions.ts", "manage supported regions"], ["api/mail/receipts.ts", "email booking receipts"], ["api/metrics/popularity.ts", "rank destinations by views"], ["api/currency/rates.ts", "convert displayed currency"]] },
  { area: "observability", target: "pkg/alerts/evaluator.ts", responsibility: "evaluate alert rules against incoming service metrics", relevant: [["pkg/metrics/timeseries.ts", "query time series metric samples"], ["pkg/alerts/rules.ts", "load thresholds and alert rule definitions"]], distractors: [["pkg/auth/policy.ts", "authorize service users"], ["pkg/logging/format.ts", "format structured logs"], ["pkg/deploy/manifest.ts", "build deployment manifest"], ["pkg/dashboard/widgets.ts", "render monitoring widgets"], ["pkg/notify/webhook.ts", "deliver alert notifications"], ["pkg/storage/archive.ts", "archive old log files"], ["pkg/config/loader.ts", "load runtime configuration"], ["pkg/cli/commands.ts", "parse command line options"]] },
];

function buildQueries(): Query[] {
  return scenarios.map((scenario) => {
    const relevant = scenario.relevant.map(([path, description]) => ({ path, description }));
    const distractors = scenario.distractors.map(([path, description]) => ({ path, description }));
    // Deliberately put useful context after unrelated entries to make first-k meaningful.
    const plan = [...distractors, ...relevant];
    return { target: { path: scenario.target, description: scenario.responsibility }, plan, relevant: relevant.map((file) => file.path) };
  });
}

describe("generated-code plan context retrieval", () => {
  it("measures hand-labeled Recall@3 against first-3 across diverse planned files", () => {
    const queries = buildQueries();
    const latency: number[] = [];
    let hits = 0;
    let baselineHits = 0;
    let selectedChars = 0;
    let wholePlanChars = 0;
    for (const query of queries) {
      const start = performance.now();
      const selected = retrievePlanContext(query.target, query.plan, 1500).slice(0, 3);
      latency.push(performance.now() - start);
      const relevant = new Set(query.relevant);
      hits += selected.filter((file) => relevant.has(file.path)).length;
      baselineHits += query.plan.slice(0, 3).filter((file) => relevant.has(file.path)).length;
      selectedChars += selected.reduce((sum, file) => sum + file.path.length + file.description.length + 4, 0);
      wholePlanChars += query.plan.reduce((sum, file) => sum + file.path.length + file.description.length + 4, 0);
    }
    const relevantTotal = queries.reduce((sum, query) => sum + query.relevant.length, 0);
    const p95 = [...latency].sort((a, b) => a - b)[Math.ceil(latency.length * 0.95) - 1];
    console.log(`PLAN_CONTEXT_EVAL ${JSON.stringify({ queries: queries.length, candidateFiles: queries.reduce((sum, query) => sum + query.plan.length, 0), relevantJudgments: relevantTotal, recallAt3: hits / relevantTotal, first3Recall: baselineHits / relevantTotal, latencyP95Ms: Number(p95.toFixed(3)), selectedDescriptionChars: selectedChars, wholePlanDescriptionChars: wholePlanChars, inferenceRequests: 0, externalApiCalls: 0 })}`);
    expect(queries.reduce((sum, query) => sum + query.plan.length, 0)).toBeGreaterThanOrEqual(50);
    expect(hits).toBeGreaterThan(baselineHits);
    expect(selectedChars).toBeLessThan(wholePlanChars);
  });
});
