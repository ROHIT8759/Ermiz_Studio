// Each line defines a target, a planning description and one reference dependency.
// The third field is removed before ranking. Plans retain natural file order.
export const fixtures = [
  [
    "billing/invoice.ts|Post a sale and allocate a receipt to an invoice|ledger/receipt.ts",
    "catalog/search.ts|Look up products by name or supplier SKU|catalog/product.ts",
    "warehouse/reserve.ts|Reserve available stock for order lines|warehouse/stock.ts",
    "ledger/receipt.ts|Apply an invoice payment and recalculate the balance|billing/invoice.ts",
    "billing/creditMemo.ts|Reverse sales tax on a returned item|billing/tax.ts",
    "catalog/product.ts|Define product barcode, supplier and stock fields|warehouse/stock.ts",
    "orders/cart.ts|Build order lines with product prices from the catalog|catalog/product.ts",
    "warehouse/stock.ts|Track quantities and available units after reservations|warehouse/reserve.ts",
    "billing/tax.ts|Calculate tax based on the product category and region|catalog/product.ts",
    "reports/aging.ts|Group overdue invoice balances into monthly buckets|billing/invoice.ts"
  ],
  [
    "transport/connect.ts|Bind a WebSocket to an authenticated session|auth/session.ts",
    "history/page.ts|Return messages in descending order using a cursor|history/cursor.ts",
    "rooms/join.ts|Check membership before subscribing to a room|rooms/members.ts",
    "uploads/preview.ts|Create an image thumbnail after a successful upload|uploads/image.ts",
    "history/cursor.ts|Encode the timestamp and ID of the last message on a page|history/page.ts",
    "auth/session.ts|Verify the access token before accepting a socket|auth/token.ts",
    "rooms/members.ts|Store room participants and membership expiry|rooms/join.ts",
    "uploads/image.ts|Validate image MIME and size before generating a preview|uploads/preview.ts",
    "auth/token.ts|Sign a short-lived token with session claims|auth/session.ts",
    "messages/send.ts|Check room membership and append a text message|rooms/members.ts"
  ],
  [
    "api/patients.py|Retrieve patient history with consent verification|privacy/consent.py",
    "calendar/slots.py|Compute clinician availability using shift boundaries|calendar/shifts.py",
    "visits/checkin.py|Confirm an appointment and mark the patient present|api/appointments.py",
    "privacy/consent.py|Store patient permissions and withdrawal dates|api/patients.py",
    "labs/samples.py|Link a collected sample to its lab order|labs/orders.py",
    "api/appointments.py|Schedule a visit using available calendar slots|calendar/slots.py",
    "labs/orders.py|Record the requested tests and sample identifiers|labs/samples.py",
    "calendar/shifts.py|Represent clinic opening hours and clinician duty slots|calendar/slots.py",
    "jobs/reminder.py|Send tomorrow's appointment reminders to patients|api/appointments.py",
    "privacy/export.py|Verify consent before exporting personal records|privacy/consent.py"
  ],
  [
    "api/trips.ts|Build an itinerary from confirmed bookings|reservations/bookings.ts",
    "search/fares.ts|Show ticket fares in the chosen currency|payments/currency.ts",
    "reservations/hold.ts|Place an expiring hold on a seat|seating/map.ts",
    "airports/localTime.ts|Convert a flight departure using airport time zones|airports/registry.ts",
    "payments/currency.ts|Convert ticket prices using exchange rates|payments/rates.ts",
    "reservations/bookings.ts|Confirm a seat after checking its hold|reservations/hold.ts",
    "seating/map.ts|List occupied and available seats for a flight|reservations/bookings.ts",
    "payments/rates.ts|Fetch daily currency exchange tables|payments/currency.ts",
    "airports/registry.ts|Look up the timezone for an airport code|airports/localTime.ts",
    "jobs/release.ts|Free seats when a reservation hold has expired|reservations/hold.ts"
  ],
  [
    "runtime/worker.ts|Execute queued jobs with a retry policy|runtime/retry.ts",
    "logs/redact.ts|Strip sensitive fields before writing an event|logs/writer.ts",
    "alerts/rules.ts|Set alert thresholds for time series metrics|metrics/series.ts",
    "runtime/retry.ts|Delay failed worker jobs using exponential backoff|runtime/worker.ts",
    "metrics/series.ts|Store time series values for dashboard charts|dashboard/chart.ts",
    "alerts/evaluate.ts|Compare incoming metrics with the configured rules|alerts/rules.ts",
    "logs/writer.ts|Redact private attributes from log events|logs/redact.ts",
    "api/status.ts|Expose the worker readiness probe|runtime/worker.ts",
    "dashboard/chart.ts|Render a time series for a selected service|metrics/series.ts",
    "notify/webhook.ts|Deliver an alert when its rule fires|alerts/evaluate.ts"
  ],
  [
    "ingest/pdf.py|Extract text from scanned pages using OCR|ingest/ocr.py",
    "retrieval/index.py|Index document chunks by embedding vector|models/embedding.py",
    "agents/tools.py|Validate a tool payload against its schema|agents/schema.py",
    "models/embedding.py|Encode document chunks returned by the splitter|ingest/splitter.py",
    "eval/recall.py|Compare search results with annotated passages|retrieval/search.py",
    "ingest/ocr.py|Read words and coordinates from PDF page images|ingest/pdf.py",
    "agents/schema.py|Infer JSON properties from tool signatures|agents/tools.py",
    "retrieval/search.py|Rank passages with the vector index|retrieval/index.py",
    "ingest/splitter.py|Chunk the extracted PDF text into passages|ingest/pdf.py",
    "agents/dispatch.py|Invoke a registered tool only after payload validation|agents/tools.py"
  ]
]
