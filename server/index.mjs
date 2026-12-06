// Gecko Pocket proxy. Holds the CoinGecko key so the APK has no secrets.
// Wallet sign in (SIWS via Mobile Wallet Adapter), watchlist, alerts with Expo push, safety scan, tokenized stocks, swap build.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { SignJWT, jwtVerify } from "jose";
import nacl from "tweetnacl";
import bs58 from "bs58";

const __dir = path.dirname(fileURLToPath(import.meta.url));
try { for (const l of fs.readFileSync(path.join(__dir, ".env"), "utf8").split("\n")) { const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2]; } } catch {}

const PORT = Number(process.env.PORT || 8787);
const SECRET = new TextEncoder().encode(process.env.SESSION_SECRET || "dev-only-change-me-dev-only-change-me");
if (!process.env.SESSION_SECRET) console.warn("SESSION_SECRET is not set. Using an insecure dev secret.");
const DOMAIN = process.env.SIWS_DOMAIN || "gecko-pocket-api.onrender.com";
const URI = process.env.SIWS_URI || "https://gecko-pocket-api.onrender.com";
const SOL = "So11111111111111111111111111111111111111112";
const NATIVE = "11111111111111111111111111111111";

// ---------- CoinGecko ----------
const key = process.env.COINGECKO_API_KEY?.trim();
const plan = (process.env.COINGECKO_API_PLAN || (key ? "pro" : "public")).toLowerCase();
const CG = process.env.COINGECKO_BASE_URL ? { base: process.env.COINGECKO_BASE_URL, h: {} }
  : key && plan === "demo" ? { base: "https://api.coingecko.com/api/v3", h: { "x-cg-demo-api-key": key } }
  : key ? { base: "https://pro-api.coingecko.com/api/v3", h: { "x-cg-pro-api-key": key } }
  : { base: "https://api.coingecko.com/api/v3", h: {} };
const cache = new Map();
async function cg(p, params = {}, ttl = 30) {
  const q = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString();
  const url = p + (q ? "?" + q : "");
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < ttl * 1000) return hit.data;
  let res;
  try { res = await fetch(CG.base + url, { headers: { accept: "application/json", ...CG.h } }); } catch { throw new Error("Could not reach the CoinGecko API."); }
  if (!res.ok) { const e = new Error(`CoinGecko API ${res.status} for ${p}`); e.status = res.status; throw e; }
  const data = await res.json();
  cache.set(url, { at: Date.now(), data });
  if (cache.size > 600) cache.delete(cache.keys().next().value);
  return data;
}
const cgTry = (...a) => cg(...a).catch(() => null);
const num = (v) => (v === null || v === undefined || v === "" || Number.isNaN(Number(v)) ? null : Number(v));
const isMint = (s) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(String(s || ""));

async function prices(mints) {
  const list = [...new Set(mints)].slice(0, 30);
  if (!list.length) return {};
  const d = await cg(`/onchain/simple/networks/solana/token_price/${list.join(",")}`, { include_24hr_price_change: "true", include_total_reserve_in_usd: "true" }, 20);
  const a = d?.data?.attributes || {};
  return Object.fromEntries(list.map((m) => [m, { price: num(a.token_prices?.[m]), change24h: num(a.h24_price_change_percentage?.[m]), liquidityUsd: num(a.total_reserve_in_usd?.[m]) }]));
}
async function multi(mints) {
  const list = [...new Set(mints)].slice(0, 30);
  if (!list.length) return {};
  const d = await cgTry(`/onchain/networks/solana/tokens/multi/${list.join(",")}`, {}, 300);
  return Object.fromEntries((d?.data || []).map((t) => [t.attributes.address, { symbol: t.attributes.symbol, name: t.attributes.name, image: t.attributes.image_url && t.attributes.image_url !== "missing.png" ? t.attributes.image_url : null }]));
}
async function search(query) {
  const d = await cgTry("/onchain/search/pools", { query, network: "solana", include: "base_token" }, 120);
  const seen = new Map();
  for (const inc of d?.included || []) if (inc.type === "token" && !seen.has(inc.attributes.address)) seen.set(inc.attributes.address, { mint: inc.attributes.address, symbol: inc.attributes.symbol, name: inc.attributes.name, image: inc.attributes.image_url && inc.attributes.image_url !== "missing.png" ? inc.attributes.image_url : null, liquidityUsd: null });
  for (const p of d?.data || []) { const t = seen.get((p.relationships?.base_token?.data?.id || "").replace(/^solana_/, "")); if (t) t.liquidityUsd = Math.max(t.liquidityUsd || 0, Number(p.attributes?.reserve_in_usd || 0)); }
  return [...seen.values()].sort((a, b) => (b.liquidityUsd || 0) - (a.liquidityUsd || 0)).slice(0, 10);
}

// ---------- Rug scan (Gecko Pocket's own score, not a CoinGecko metric) ----------
async function scan(mint) {
  const gaps = []; let notFound = 0;
  const [infoR, mktR, holdR] = await Promise.all([
    cg(`/onchain/networks/solana/tokens/${mint}/info`, {}, 300).catch((e) => (e.status === 404 && notFound++, gaps.push(e.message), null)),
    cg(`/onchain/networks/solana/tokens/${mint}`, { include: "top_pools" }, 30).catch((e) => (e.status === 404 && notFound++, gaps.push(e.message), null)),
    cg(`/onchain/networks/solana/tokens/${mint}/top_holders`, { holders: 10 }, 300).catch(() => null),
  ]);
  if (!infoR && !mktR && notFound) throw new Error("CoinGecko has no token with this address. If you scanned a wallet address, scan a token mint instead.");
  if (!infoR && !mktR) throw new Error(gaps[0] || "CoinGecko has no data for this token.");
  const ia = infoR?.data?.attributes || {}, ma = mktR?.data?.attributes || {};
  const pool = (mktR?.included || []).find((x) => x.type === "pool")?.attributes;
  const checks = []; let score = 100;
  const add = (id, label, status, detail, points = 0) => { score -= points; checks.push({ id, label, status, detail, points }); };
  if (infoR) {
    // CoinGecko reports these as "yes" or "no" (an address also means still active). Do not treat the string "no" as active.
    const live = (v) => { const t = String(v ?? "").trim().toLowerCase(); return t === "" || t === "null" || t === "unknown" ? null : !["no", "false", "none", "0"].includes(t); };
    const mintLive = live(ia.mint_authority), freezeLive = live(ia.freeze_authority);
    mintLive === null ? add("mint", "Mint authority", "info", "Not reported by CoinGecko.") : mintLive ? add("mint", "Mint authority", "fail", "Still active. More tokens can be created.", 20) : add("mint", "Mint authority", "pass", "Revoked. Supply cannot grow.");
    freezeLive === null ? add("freeze", "Freeze authority", "info", "Not reported by CoinGecko.") : freezeLive ? add("freeze", "Freeze authority", "fail", "Still active. Your tokens can be frozen.", 15) : add("freeze", "Freeze authority", "pass", "Revoked.");
    const hp = String(ia.is_honeypot ?? "").toLowerCase();
    if (hp && hp !== "no" && hp !== "false" && hp !== "unknown" && hp !== "null") add("honeypot", "Honeypot flag", "fail", `CoinGecko reports: ${ia.is_honeypot}.`, 45);
    const gt = num(ia.gt_score);
    gt === null ? add("gt", "GT Score (CoinGecko)", "info", "No score yet.", 4) : gt >= 70 ? add("gt", "GT Score (CoinGecko)", "pass", `${gt.toFixed(0)} out of 100.`) : gt >= 40 ? add("gt", "GT Score (CoinGecko)", "warn", `${gt.toFixed(0)} out of 100.`, 8) : add("gt", "GT Score (CoinGecko)", "fail", `${gt.toFixed(0)} out of 100.`, 15);
    const t10 = num(ia.holders?.distribution_percentage?.top_10);
    if (t10 !== null) t10 > 60 ? add("top10", "Top 10 holders", "fail", `Own ${t10.toFixed(0)}%.`, 15) : t10 > 35 ? add("top10", "Top 10 holders", "warn", `Own ${t10.toFixed(0)}%.`, 6) : add("top10", "Top 10 holders", "pass", `Own ${t10.toFixed(0)}%.`);
    const dev = num(ia.developer_holding_percentage);
    if (dev !== null && dev > 10) add("dev", "Developer holding", dev > 25 ? "fail" : "warn", `Dev wallet holds ${dev.toFixed(1)}%.`, dev > 25 ? 12 : 6);
    const hc = num(ia.holders?.count);
    if (hc !== null) hc < 200 ? add("holders", "Holder count", "warn", `Only ${hc} holders.`, 6) : add("holders", "Holder count", "pass", `${hc.toLocaleString("en-US")} holders.`);
  }
  const liq = num(ma.total_reserve_in_usd);
  liq === null ? add("liq", "Liquidity", "info", "No pool data.", 10) : liq < 10000 ? add("liq", "Liquidity", "fail", `$${Math.round(liq).toLocaleString("en-US")} in pools. Exits will be costly.`, 20) : liq < 100000 ? add("liq", "Liquidity", "warn", `$${Math.round(liq).toLocaleString("en-US")} in pools. Small trades only.`, 8) : add("liq", "Liquidity", "pass", `$${Math.round(liq).toLocaleString("en-US")} in pools.`);
  if (pool?.pool_created_at) { const days = (Date.now() - new Date(pool.pool_created_at).getTime()) / 86400000; days < 2 ? add("age", "Pool age", "warn", "Top pool is under 2 days old.", 8) : add("age", "Pool age", "pass", `Top pool is ${Math.round(days)} days old.`); }
  const b = num(pool?.transactions?.h24?.buys), s = num(pool?.transactions?.h24?.sells);
  if (b !== null && s !== null && b + s > 40 && (s === 0 || b / s > 6)) add("flow", "Buy and sell balance", "warn", `${b} buys vs ${s} sells in 24h. Sells may be blocked.`, 8);
  score = Math.max(0, Math.min(100, Math.round(score)));
  const honey = checks.some((c) => c.id === "honeypot");
  const verdict = honey || score < 50 ? "danger" : score < 75 ? "caution" : "ok";
  const fails = checks.filter((c) => c.status === "fail").length;
  return { mint, name: ia.name || ma.name || "Unknown", symbol: ia.symbol || ma.symbol || "?", priceUsd: num(ma.price_usd), liquidityUsd: liq, score, verdict, headline: verdict === "danger" ? `${fails} serious red flag${fails === 1 ? "" : "s"}. Do not buy.` : verdict === "caution" ? "Some warning signs. Small amounts only." : "No major red flags in the data we can read.", checks, gaps };
}

// ---------- Tokenized stocks board ----------
function usClose(now = new Date()) {
  const ny = (d) => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour12: false, weekday: "short", hour: "2-digit", minute: "2-digit" }).formatToParts(d).map((x) => [x.type, x.value])); return { wd: p.weekday, h: Number(p.hour) % 24, m: Number(p.minute) }; };
  for (let back = 0; back < 8; back++) { const day = new Date(now.getTime() - back * 86400000); for (const uh of [20, 21]) { const c = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), uh)); const p = ny(c); if (p.h === 16 && p.m === 0 && p.wd !== "Sat" && p.wd !== "Sun" && c <= now) return { close: c, ny }; } }
  return { close: new Date(now.getTime() - 86400000), ny };
}
async function stocks() {
  const cats = (process.env.XSTOCK_CATEGORIES || "xstocks-ecosystem,tokenized-stock").split(",");
  const parts = await Promise.all(cats.map((category) => cgTry("/coins/markets", { vs_currency: "usd", category, order: "volume_desc", per_page: 100, sparkline: "true" }, 60)));
  const coins = new Map(); parts.forEach((p) => (p || []).forEach((c) => coins.set(c.id, c)));
  if (!coins.size) throw new Error("CoinGecko returned no tokenized stocks.");
  const list = (await cgTry("/coins/list", { include_platform: "true" }, 6 * 3600)) || [];
  const mintOf = new Map(); for (const c of list) if (coins.has(c.id) && c.platforms?.solana) mintOf.set(c.id, c.platforms.solana);
  const sol = [...coins.values()].filter((c) => mintOf.has(c.id));
  const dex = {}; const ms = sol.map((c) => mintOf.get(c.id));
  for (let i = 0; i < ms.length; i += 30) Object.assign(dex, await prices(ms.slice(i, i + 30)).catch(() => ({})));
  const now = new Date(); const { close, ny } = usClose(now);
  const rows = sol.map((c) => {
    const spark = c.sparkline_in_7d?.price || []; const upd = c.last_updated ? new Date(c.last_updated).getTime() : now.getTime();
    let closePrice = null; if (spark.length > 24) closePrice = num(spark[Math.min(spark.length - 1, Math.max(0, spark.length - 1 - Math.round((upd - close.getTime()) / 3600000)))]);
    const price = num(c.current_price); const d = dex[mintOf.get(c.id)];
    return { id: c.id, ticker: String(c.symbol).replace(/x$/i, "").toUpperCase(), name: c.name, mint: mintOf.get(c.id), price, sinceClosePct: closePrice ? ((price - closePrice) / closePrice) * 100 : null, spreadPct: d?.price && price ? ((d.price - price) / price) * 100 : null, liquidityUsd: d?.liquidityUsd ?? null };
  }).sort((a, b) => Math.abs(b.sinceClosePct ?? 0) - Math.abs(a.sinceClosePct ?? 0));
  const p = ny(now); const open = p.wd !== "Sat" && p.wd !== "Sun" && p.h * 60 + p.m >= 570 && p.h < 16;
  return { rows, open, closeAt: close.toISOString() };
}

// ---------- Jupiter ----------
const JUP = (process.env.JUPITER_API_URL || "https://lite-api.jup.ag").replace(/\/$/, "");
const jupH = process.env.JUPITER_API_KEY ? { "x-api-key": process.env.JUPITER_API_KEY } : {};
async function buildSwap(mint, sol, account, slippageBps) {
  const q = await fetch(`${JUP}/swap/v1/quote?` + new URLSearchParams({ inputMint: SOL, outputMint: mint, amount: String(Math.round(sol * 1e9)), slippageBps: String(slippageBps), restrictIntermediateTokens: "true" }), { headers: jupH }).catch(() => { throw new Error("Could not reach Jupiter."); });
  const quote = await q.json().catch(() => ({})); if (!q.ok || quote.error) throw new Error(`Jupiter quote failed: ${quote.error || q.status}`);
  const r = await fetch(`${JUP}/swap/v1/swap`, { method: "POST", headers: { "content-type": "application/json", ...jupH }, body: JSON.stringify({ quoteResponse: quote, userPublicKey: account, wrapAndUnwrapSol: true, dynamicComputeUnitLimit: true }) });
  const b = await r.json().catch(() => ({})); if (!r.ok || !b.swapTransaction) throw new Error(`Jupiter swap build failed: ${b.error || r.status}`);
  return b.swapTransaction;
}

// ---------- Storage ----------
const DB_FILE = path.join(__dir, "data", "db.json");
let db = { users: {}, nonces: {} };
try { db = JSON.parse(fs.readFileSync(DB_FILE, "utf8")); } catch {}
db.users ||= {}; db.nonces ||= {};
let dirty = false;
const save = () => { dirty = true; };
setInterval(() => { if (!dirty) return; dirty = false; fs.mkdirSync(path.dirname(DB_FILE), { recursive: true }); fs.writeFileSync(DB_FILE, JSON.stringify(db)); }, 2000).unref();
const user = (addr) => (db.users[addr] ||= { watch: [], alerts: [], push: [] });

// ---------- Auth ----------
const sessions = async (address) => new SignJWT({ address }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("30d").sign(SECRET);
async function authed(req) {
  const h = req.headers.authorization || ""; if (!h.startsWith("Bearer ")) return null;
  try { const { payload } = await jwtVerify(h.slice(7), SECRET); return String(payload.address); } catch { return null; }
}
const b64 = (s) => Uint8Array.from(Buffer.from(String(s), "base64"));

// ---------- HTTP ----------
const send = (res, code, body) => { res.writeHead(code, { "content-type": "application/json", "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, authorization" }); res.end(JSON.stringify(body)); };
const readBody = (req) => new Promise((ok) => { let s = ""; req.on("data", (c) => { s += c; if (s.length > 100_000) req.destroy(); }); req.on("end", () => { try { ok(JSON.parse(s || "{}")); } catch { ok({}); } }); });

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") return send(res, 204, {});
  const url = new URL(req.url, "http://x"); const p = url.pathname; const body = req.method === "GET" || req.method === "DELETE" ? {} : await readBody(req);
  try {
    if (p === "/health") return send(res, 200, { ok: true, coingecko: plan });

    // Preview only (PREVIEW_MODE=1): lets the web preview skip the phone wallet so screenshots can be taken. Off by default.
    if (p === "/dev/token" && process.env.PREVIEW_MODE === "1") { const address = "PreviewWa11et1111111111111111111111111111111"; user(address); save(); return send(res, 200, { token: await sessions(address), address }); }

    // Sign in: single use nonce, wallet signs a SIWS message inside authorize(), we verify the ed25519 signature.
    if (p === "/auth/nonce") {
      const nonce = crypto.randomBytes(16).toString("hex"); const now = Date.now();
      for (const [k, v] of Object.entries(db.nonces)) if (now - v > 300000) delete db.nonces[k];
      db.nonces[nonce] = now;
      return send(res, 200, { domain: DOMAIN, uri: URI, statement: "Sign in to Gecko Pocket. This does not cost anything.", nonce, version: "1", chainId: "mainnet", issuedAt: new Date(now).toISOString(), expirationTime: new Date(now + 300000).toISOString() });
    }
    if (p === "/auth/verify") {
      const { nonce, signInResult: r } = body;
      if (!nonce || !db.nonces[nonce]) return send(res, 400, { error: "Sign in expired. Try again." });
      delete db.nonces[nonce];
      if (!r?.address || !r?.signed_message || !r?.signature) return send(res, 400, { error: "Wallet returned no signature." });
      const pub = b64(r.address), msg = b64(r.signed_message), sig = b64(r.signature);
      if (pub.length !== 32 || sig.length !== 64) return send(res, 400, { error: "Bad signature format." });
      if (!nacl.sign.detached.verify(msg, sig, pub)) return send(res, 401, { error: "Signature check failed." });
      const text = Buffer.from(msg).toString("utf8"); const address = bs58.encode(pub);
      if (!text.includes(nonce) || !text.startsWith(DOMAIN) || !text.includes(address)) return send(res, 401, { error: "Sign in message does not match." });
      user(address); save();
      return send(res, 200, { token: await sessions(address), address });
    }

    if (p === "/stocks" || p.startsWith("/search") || p === "/watch" || p.startsWith("/watch/") || p.startsWith("/alerts") || p.startsWith("/scan/") || p === "/swap/build" || p === "/push/register" || p === "/auth/logout") {
      const addr = await authed(req); if (!addr) return send(res, 401, { error: "Sign in with your wallet." });
      const u = user(addr);
      if (p === "/auth/logout") { u.push = []; save(); return send(res, 200, { ok: true }); }
      if (p === "/search") { const q = (url.searchParams.get("q") || "").trim(); if (q.length < 2) return send(res, 200, { results: [] }); if (isMint(q)) { const t = (await multi([q]))[q]; return send(res, 200, { results: [{ mint: q, symbol: t?.symbol || q.slice(0, 4), name: t?.name || "Custom mint", image: t?.image || null, liquidityUsd: null }] }); } return send(res, 200, { results: await search(q) }); }
      if (p === "/stocks") return send(res, 200, await stocks());
      if (p.startsWith("/scan/")) { const m = p.slice(6); if (!isMint(m)) return send(res, 400, { error: "Bad mint." }); return send(res, 200, { report: await scan(m) }); }
      if (p === "/watch" && req.method === "GET") {
        const mints = u.watch; const [pr, meta] = await Promise.all([prices(mints).catch(() => ({})), multi(mints).catch(() => ({}))]);
        return send(res, 200, { items: mints.map((m) => ({ mint: m, symbol: meta[m]?.symbol || m.slice(0, 4), name: meta[m]?.name || "", image: meta[m]?.image || null, price: pr[m]?.price ?? null, change24h: pr[m]?.change24h ?? null, liquidityUsd: pr[m]?.liquidityUsd ?? null })) });
      }
      if (p === "/watch" && req.method === "POST") { if (!isMint(body.mint)) return send(res, 400, { error: "Bad mint." }); if (u.watch.length >= 40) return send(res, 400, { error: "Watchlist is full (40)." }); if (!u.watch.includes(body.mint)) u.watch.push(body.mint); save(); return send(res, 200, { ok: true }); }
      if (p.startsWith("/watch/") && req.method === "DELETE") { u.watch = u.watch.filter((m) => m !== p.slice(7)); save(); return send(res, 200, { ok: true }); }
      if (p === "/alerts" && req.method === "GET") return send(res, 200, { alerts: u.alerts });
      if (p === "/alerts" && req.method === "POST") {
        const kinds = ["price_above", "price_below", "liquidity_below", "move_pct"]; const v = Number(body.value);
        if (!isMint(body.mint) || !kinds.includes(body.kind) || !(v > 0)) return send(res, 400, { error: "Bad alert." });
        if (u.alerts.length >= 30) return send(res, 400, { error: "Alert limit reached (30)." });
        u.alerts.push({ id: crypto.randomBytes(6).toString("hex"), mint: body.mint, symbol: String(body.symbol || "?").slice(0, 12), kind: body.kind, value: v, firedAt: null }); save(); return send(res, 200, { ok: true });
      }
      if (p.startsWith("/alerts/") && req.method === "DELETE") { u.alerts = u.alerts.filter((a) => a.id !== p.slice(8)); save(); return send(res, 200, { ok: true }); }
      if (p === "/push/register") { const t = String(body.token || ""); if (!/^ExponentPushToken\[.+\]$/.test(t)) return send(res, 400, { error: "Bad push token." }); if (!u.push.includes(t)) u.push = [...u.push, t].slice(-5); save(); return send(res, 200, { ok: true }); }
      if (p === "/swap/build") {
        const sol = Number(body.sol); if (!isMint(body.mint) || !(sol >= 0.001 && sol <= 5)) return send(res, 400, { error: "Bad swap request." });
        const r = await scan(body.mint); if (r.verdict === "danger") return send(res, 409, { error: `Blocked. ${r.headline}` });
        return send(res, 200, { transaction: await buildSwap(body.mint, sol, addr, r.verdict === "caution" ? 100 : 50), message: `Safety score ${r.score}/100` });
      }
    }
    send(res, 404, { error: "Not found" });
  } catch (e) { send(res, 502, { error: String(e?.message || e).slice(0, 200) }); }
});

// ---------- Alert poller: every minute, check CoinGecko, push through Expo ----------
async function poll() {
  const all = Object.entries(db.users).filter(([, u]) => u.alerts.some((a) => !a.firedAt) && u.push.length);
  if (!all.length) return;
  const mints = [...new Set(all.flatMap(([, u]) => u.alerts.filter((a) => !a.firedAt).map((a) => a.mint)))];
  const pr = {}; for (let i = 0; i < mints.length; i += 30) Object.assign(pr, await prices(mints.slice(i, i + 30)).catch(() => ({})));
  const msgs = [];
  for (const [, u] of all) for (const a of u.alerts) {
    if (a.firedAt) continue; const d = pr[a.mint]; if (!d) continue;
    const hit = a.kind === "price_above" ? d.price !== null && d.price >= a.value : a.kind === "price_below" ? d.price !== null && d.price <= a.value : a.kind === "liquidity_below" ? d.liquidityUsd !== null && d.liquidityUsd <= a.value : d.change24h !== null && Math.abs(d.change24h) >= a.value;
    if (!hit) continue; a.firedAt = Date.now();
    const body = a.kind === "move_pct" ? `${a.symbol} moved ${d.change24h?.toFixed(1)}% in 24h` : a.kind === "liquidity_below" ? `${a.symbol} liquidity is now $${Math.round(d.liquidityUsd).toLocaleString("en-US")}` : `${a.symbol} price is now $${d.price}`;
    for (const to of u.push) msgs.push({ to, title: "Gecko Pocket alert", body: body + ". Data: CoinGecko API", channelId: "alerts" });
  }
  if (msgs.length) { save(); await fetch("https://exp.host/--/api/v2/push/send", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(msgs) }).catch(() => {}); }
}
setInterval(() => poll().catch(() => {}), 60000).unref();

server.listen(PORT, () => console.log(`Gecko Pocket server on :${PORT} (CoinGecko ${plan})`));
