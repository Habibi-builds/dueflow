// Paystack (test mode) checks. Prints a pass/fail table.
//
//   npm run test:paystack        offline: fetch is stubbed, no network. Use this by default.
//   npm run test:paystack:live   calls Paystack's TEST API with PAYSTACK_SECRET_KEY (sk_test_ only):
//                                makes a payment link for Ajo Circle and checks it isn't counted as paid yet.

import { existsSync } from "node:fs";
import { NextRequest } from "next/server";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const LIVE = process.argv.includes("--live");

const rows: string[][] = [];
let failed = 0;
const row = (kind: string, id: string, ok: boolean, note: string) => {
  if (!ok) failed++;
  rows.push([kind, id, ok ? "PASS" : "FAIL", note]);
};
const pad = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s.padEnd(n));

async function main() {
  const { checkTransaction, paystackKey, makeReference, payerEmail, balanceKobo } = await import("../lib/paystack");
  const { getSampleDeals } = await import("../lib/sample-deals");
  const { POST: initPOST } = await import("../app/api/paystack/init/route");
  const { GET: verifyGET } = await import("../app/api/paystack/verify/route");
  const { GET: statusGET } = await import("../app/api/paystack/status/route");

  const deals = getSampleDeals("2026-12-18");
  const ajo = deals.find((d) => d.id === "ajo-circle")!;
  const realKey = process.env.PAYSTACK_SECRET_KEY;

  // ---- The verify check (offline) ----
  const ref = "INV-0005-abc123";
  const good = { status: "success", reference: ref, amount: 12_000_000, currency: "NGN", paid_at: "2026-12-18T10:00:00.000Z", channel: "card", metadata: { deal_id: "ajo-circle", expected_kobo: 12_000_000 } };
  const cases: [string, object, boolean][] = [
    ["success, NGN, exact balance", good, true],
    ["metadata as a JSON string", { ...good, metadata: JSON.stringify(good.metadata) }, true],
    ["abandoned", { ...good, status: "abandoned" }, false],
    ["failed", { ...good, status: "failed" }, false],
    ["amount ₦1 short", { ...good, amount: 11_999_900 }, false],
    ["amount more than balance", { ...good, amount: 12_000_100 }, false],
    ["currency USD", { ...good, currency: "USD" }, false],
    ["no expected amount (not our link)", { ...good, metadata: {} }, false],
    ["different reference", { ...good, reference: "INV-0005-zzz999" }, false],
  ];
  for (const [id, t, expect] of cases) {
    const v = checkTransaction(t, ref);
    row("verify", id, v.paid === expect, `${v.paid ? "paid" : "not paid"}. ${v.reason}`);
  }
  const v = checkTransaction(good, ref);
  row("verify", "returns amount, paidAt, channel, dealId", v.amount === 120000 && v.paidAt === good.paid_at && v.channel === "card" && v.dealId === "ajo-circle", JSON.stringify({ amount: v.amount, channel: v.channel, dealId: v.dealId }));

  // ---- Key rules ----
  process.env.PAYSTACK_SECRET_KEY = "";
  row("key", "missing key: disabled", !paystackKey().ok && (await (await statusGET()).json()).enabled === false, "status says enabled: false");
  process.env.PAYSTACK_SECRET_KEY = "sk_live_not_a_real_key";
  const liveState = paystackKey();
  const liveInit = await initPOST(new NextRequest("http://localhost:3123/api/paystack/init", { method: "POST", body: JSON.stringify({ dealId: ajo.id, deal: ajo }) }));
  const liveVerify = await verifyGET(new NextRequest(`http://localhost:3123/api/paystack/verify?reference=${ref}`));
  row("key", "live key refused everywhere", !liveState.ok && liveState.reason === "live" && liveInit.status === 403 && liveVerify.status === 403 && (await (await statusGET()).json()).enabled === false, `init ${liveInit.status}, verify ${liveVerify.status}`);
  process.env.PAYSTACK_SECRET_KEY = "pk_test_public_key";
  row("key", "public key refused", !paystackKey().ok, "only sk_test_ is accepted");

  // ---- Helpers ----
  const r = makeReference("INV-0005");
  row("helper", "reference = invoice + suffix", /^INV-0005-[a-z0-9]{6}$/.test(r) && r !== makeReference("INV-0005"), r);
  row("helper", ".example email becomes .example.com", payerEmail({ brand: "X", brandEmail: "hi@x.example" }) === "hi@x.example.com", payerEmail({ brand: "X", brandEmail: "hi@x.example" }));
  row("helper", "brand email used", payerEmail(ajo) === "team@ajocircle.example.com", payerEmail(ajo));
  row("helper", "placeholder email", payerEmail({ brand: "Glow Lab & Co", brandEmail: null }) === "billing@glowlabco.example.com", payerEmail({ brand: "Glow Lab & Co", brandEmail: null }));
  const due = balanceKobo(ajo);
  row("helper", "Ajo balance ₦120,000 = 12,000,000 kobo", due?.kobo === 12_000_000 && due.invoiceNumber === "INV-0005", JSON.stringify(due));
  row("helper", "paid deal: nothing to pay", balanceKobo(deals.find((d) => d.id === "tasty-bites")!) === null, "null");

  if (!LIVE) {
    // ---- Routes with fetch stubbed ----
    process.env.PAYSTACK_SECRET_KEY = "sk_test_offline_fake";
    const realFetch = globalThis.fetch;
    let sent: { url: string; body: Record<string, unknown>; auth: string } | null = null;
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      sent = { url: String(url), body, auth: String((init?.headers as Record<string, string>)?.Authorization ?? "") };
      if (String(url).endsWith("/transaction/initialize")) {
        return new Response(JSON.stringify({ status: true, data: { authorization_url: "https://checkout.paystack.com/fake", access_code: "x", reference: body.reference } }));
      }
      return new Response(JSON.stringify({ status: true, data: { ...good, reference: decodeURIComponent(String(url).split("/").pop()!) } }));
    }) as typeof fetch;

    const res = await initPOST(new NextRequest("http://localhost:3123/api/paystack/init", { method: "POST", body: JSON.stringify({ dealId: ajo.id, deal: ajo }) }));
    const data = await res.json();
    const s = sent as unknown as { url: string; body: Record<string, unknown>; auth: string };
    row("init", "sends balance in kobo, NGN, callback", res.status === 200 && s.body.amount === 12_000_000 && s.body.currency === "NGN" && s.body.callback_url === "http://localhost:3123/pay/return" && s.body.email === "team@ajocircle.example.com", JSON.stringify({ amount: s.body.amount, callback: s.body.callback_url }));
    row("init", "expected amount kept in metadata", (s.body.metadata as Record<string, unknown>)?.expected_kobo === 12_000_000 && (s.body.metadata as Record<string, unknown>)?.deal_id === "ajo-circle", JSON.stringify(s.body.metadata));
    row("init", "returns url + reference", data.authorizationUrl === "https://checkout.paystack.com/fake" && /^INV-0005-/.test(data.reference) && data.amount === 120000, data.reference);
    const bad = await initPOST(new NextRequest("http://localhost:3123/api/paystack/init", { method: "POST", body: JSON.stringify({ dealId: "tasty-bites", deal: deals.find((d) => d.id === "tasty-bites") }) }));
    row("init", "paid deal refused", bad.status === 400, `${bad.status}`);
    const mismatch = await initPOST(new NextRequest("http://localhost:3123/api/paystack/init", { method: "POST", body: JSON.stringify({ dealId: "other", deal: ajo }) }));
    row("init", "dealId must match the deal", mismatch.status === 400, `${mismatch.status}`);

    const vr = await verifyGET(new NextRequest(`http://localhost:3123/api/paystack/verify?reference=${ref}`));
    const vd = await vr.json();
    row("verify", "route: paid with amount, paidAt, channel", vr.status === 200 && vd.paid === true && vd.amount === 120000 && vd.channel === "card", JSON.stringify(vd).slice(0, 90));
    const inj = await verifyGET(new NextRequest(`http://localhost:3123/api/paystack/verify?reference=${encodeURIComponent("../../customer")}`));
    row("verify", "odd reference rejected", inj.status === 400, `${inj.status}`);
    globalThis.fetch = realFetch;
  } else {
    // ---- Paystack TEST API ----
    process.env.PAYSTACK_SECRET_KEY = realKey;
    const state = paystackKey();
    if (!state.ok) {
      row("live", "test key present", false, state.reason === "live" ? "PAYSTACK_SECRET_KEY is not sk_test_. Refusing." : "PAYSTACK_SECRET_KEY missing.");
    } else {
      const res = await initPOST(new NextRequest("http://localhost:3000/api/paystack/init", { method: "POST", body: JSON.stringify({ dealId: ajo.id, deal: ajo }) }));
      const data = await res.json();
      row("live", "init returns a checkout link", res.status === 200 && /^https:\/\/checkout\.paystack\.com\//.test(data.authorizationUrl), `${res.status} ${data.authorizationUrl ?? data.error}`);
      if (data.reference) {
        const vr = await verifyGET(new NextRequest(`http://localhost:3000/api/paystack/verify?reference=${data.reference}`));
        const vd = await vr.json();
        row("live", "unpaid link is not counted as paid", vr.status === 200 && vd.paid === false, `${vd.reason}`);
      }
      const unknown = await verifyGET(new NextRequest("http://localhost:3000/api/paystack/verify?reference=INV-0005-nope00"));
      row("live", "unknown reference: error, not paid", unknown.status !== 200, `${unknown.status} ${(await unknown.json()).error}`);
    }
  }
  process.env.PAYSTACK_SECRET_KEY = realKey;

  console.log(`${LIVE ? "LIVE (Paystack test API)" : "OFFLINE"} run\n`);
  const widths = [7, 40, 5];
  console.log(["Kind", "Case", "Ok", "Result"].map((h, i) => pad(h, widths[i] ?? 0)).join("  "));
  for (const r of rows) console.log(r.map((c, i) => (i < 3 ? pad(c, widths[i]) : c.replace(/\s+/g, " ").slice(0, 100))).join("  "));
  console.log(`\n${rows.length - failed}/${rows.length} passed`);
  if (failed) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
