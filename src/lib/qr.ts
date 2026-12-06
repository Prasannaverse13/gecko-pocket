import { PublicKey } from "@solana/web3.js";

/**
 * Pull a Solana address (token mint or wallet) out of a scanned QR string.
 * Accepts a bare address, a Solana Pay style `solana:<address>?...` URI, or a link that contains one
 * (Solscan, Birdeye, a Blink or share link). Returns null when nothing valid is found.
 */
export function addressFromQr(raw: string): string | null {
  let s = String(raw || "").trim();
  try { s = decodeURIComponent(s); } catch {}
  for (const m of s.match(/[1-9A-HJ-NP-Za-km-z]{32,44}/g) || []) {
    try { if (new PublicKey(m).toBytes().length === 32) return m; } catch {}
  }
  return null;
}
