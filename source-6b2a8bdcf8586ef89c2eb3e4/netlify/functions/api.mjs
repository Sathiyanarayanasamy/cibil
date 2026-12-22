const DATA = {"ABCDE1234F": {"pan": "ABCDE1234F", "score": {"score": 785, "range_label": "Excellent", "category": "Low risk", "last_updated": "2025-11-15"}, "accounts": [{"account_number": "XXXX1234", "type": "home-loan", "status": "open", "opened_date": "2022-03-15", "current_balance": 1500000.0, "high_value": 2200000.0, "dpd": 0}, {"account_number": "XXXX5678", "type": "credit-card", "status": "open", "opened_date": "2021-06-20", "current_balance": 45000.0, "high_value": 120000.0, "dpd": 0}], "inquiries": 3, "days_past_due_total": 0, "write_off_count": 0, "settlement_count": 0}, "PQRST5678G": {"pan": "PQRST5678G", "score": {"score": 520, "range_label": "Poor", "category": "High risk", "last_updated": "2025-11-15"}, "accounts": [{"account_number": "XXXX9012", "type": "personal-loan", "status": "open", "opened_date": "2023-01-10", "current_balance": 850000.0, "high_value": 950000.0, "dpd": 90}, {"account_number": "XXXX3456", "type": "credit-card", "status": "settled", "opened_date": "2020-11-05", "closed_date": "2024-06-15", "current_balance": 0.0, "high_value": 65000.0, "dpd": 180}], "inquiries": 12, "days_past_due_total": 270, "write_off_count": 1, "settlement_count": 1}, "XYZWA9012H": {"pan": "XYZWA9012H", "score": {"score": 630, "range_label": "Average", "category": "Moderate risk", "last_updated": "2025-11-15"}, "accounts": [{"account_number": "XXXX7890", "type": "auto-loan", "status": "open", "opened_date": "2022-08-08", "current_balance": 320000.0, "high_value": 410000.0, "dpd": 30}], "inquiries": 7, "days_past_due_total": 30, "write_off_count": 0, "settlement_count": 0}};

// PLACEHOLDER, not a secret: accepted only while API_KEYS is unset, so agents can
// be connected to this synthetic data. Setting API_KEYS disables it.
const DEMO_KEY = "demo-key";

const json = (body, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export default async (req) => {
  const url = new URL(req.url);
  const [route, arg] = url.pathname.split("/").filter(Boolean);
  if (route === "health") return json({ status: "healthy", service: "cibil-mock" });

  // Keys live in the Netlify environment variable API_KEYS (comma-separated)
  const keys = (Netlify.env.get("API_KEYS") || "").split(",").map(k => k.trim()).filter(Boolean);
  if (!keys.length) keys.push(DEMO_KEY);
  if (!keys.includes(req.headers.get("x-api-key") || ""))
    return json({ detail: "Missing or invalid API key" }, 401);

  if (req.method === "POST") {
    const p = new URLSearchParams(url.search);
    for (const [k, v] of new URLSearchParams(await req.text())) p.set(k, v);
    const pan = (p.get("pan") || "").trim().toUpperCase();
    if (route === "pan") return json({ pan, valid: /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan),
      format: "5 letters + 4 digits + 1 letter (e.g., ABCDE1234F)" });
    const field = p.get("field");
    const incorrect_value = p.get("incorrect_value") ?? p.get("incorrect");
    const correct_value = p.get("correct_value") ?? p.get("correct");
    if (!pan || !field || incorrect_value === null || correct_value === null)
      return json({ detail: "pan, field, incorrect_value and correct_value are required" }, 422);
    const now = new Date().toISOString();
    return json({ dispute_id: "DIS-" + now.replace(/\D/g, "").slice(0, 14), pan, field,
      incorrect_value, correct_value, status: "pending", submitted_at: now,
      estimated_resolution: "15 business days" });
  }

  const r = DATA[(arg || "").toUpperCase()];
  if (!r) return json({ detail: "Credit report not found for given PAN" }, 404);
  const { score, range_label: range, category, last_updated } = r.score;
  const summary = { pan: r.pan, score, range, category, last_updated };
  if (route === "credit-score") return json(summary);
  if (route === "accounts") return json({ pan: r.pan, accounts: r.accounts });
  if (route === "inquiries") return json({ pan: r.pan, inquiry_count: r.inquiries });

  const banks = ["HDFC Bank", "ICICI Bank", "Axis Bank", "Kotak Mahindra", "NBFC India"];
  const purposes = ["home-loan", "credit-card", "personal-loan", "auto-loan", "two-wheeler"];
  const inquiry_details = Array.from({ length: r.inquiries }, (_, i) => ({
    date: new Date(Date.UTC(2024, 0, 1) - (i + 1) * 30 * 864e5).toISOString().slice(0, 10),
    entity: banks[i % 5], purpose: purposes[i % 5] }));
  return json({ ...r, ...summary, last_generated: last_updated, inquiry_details });
};

export const config = {
  path: ["/health", "/pan/validate", "/dispute", "/credit-score/:pan",
         "/credit-report/:pan", "/accounts/:pan", "/inquiries/:pan"]
};
