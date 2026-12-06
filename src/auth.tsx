// Wallet only sign in with Mobile Wallet Adapter (works with the Seeker's Seed Vault and any MWA wallet).
// Flow: ask the server for a single use SIWS payload, let the wallet sign it inside authorize(),
// send the signed result to the server, keep the session token in SecureStore.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Platform } from "react-native";
import { getItem, setItem, delItem } from "./store";
import { transact } from "@solana-mobile/mobile-wallet-adapter-protocol-web3js";
import { api, setToken, setUnauthorizedHandler } from "./api";
import { APP_IDENTITY } from "./config";
import { registerPush } from "./push";

type Ctx = {
  ready: boolean;
  session: string | null;
  address: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  mwaAuthToken: string | null;
};
const AuthCtx = createContext<Ctx>(null as unknown as Ctx);
export const useAuth = () => useContext(AuthCtx);

const K = { session: "gp.session", address: "gp.address", mwa: "gp.mwa" };

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<string | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [mwa, setMwa] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [s, a, m] = await Promise.all([getItem(K.session), getItem(K.address), getItem(K.mwa)]);
        if (s && a) { setToken(s); setSession(s); setAddress(a); setMwa(m); registerPush().catch(() => {}); }
      } finally { setReady(true); }
    })();
  }, []);

  const clear = useCallback(async () => {
    setToken(null); setSession(null); setAddress(null); setMwa(null);
    await Promise.all([K.session, K.address, K.mwa].map((k) => delItem(k).catch(() => {})));
  }, []);

  useEffect(() => { setUnauthorizedHandler(() => { clear(); }); }, [clear]);

  const signIn = useCallback(async () => {
    if (Platform.OS === "web") {
      // Web preview only. The server must run with PREVIEW_MODE=1.
      const out = await api<{ token: string; address: string }>("/dev/token");
      await setItem(K.session, out.token); await setItem(K.address, out.address);
      setToken(out.token); setSession(out.token); setAddress(out.address);
      return;
    }
    const payload = await api<{ domain: string; uri: string; statement: string; nonce: string; issuedAt: string; expirationTime: string; version: string; chainId: string }>("/auth/nonce");
    const result = await transact(async (wallet) => {
      const auth = await wallet.authorize({
        chain: "solana:mainnet",
        identity: APP_IDENTITY,
        sign_in_payload: { domain: payload.domain, uri: payload.uri, statement: payload.statement, nonce: payload.nonce, issuedAt: payload.issuedAt, expirationTime: payload.expirationTime, version: payload.version, chainId: payload.chainId },
      });
      return auth;
    });
    if (!result.sign_in_result) throw new Error("Your wallet did not sign the sign in message. Update the wallet app and try again.");
    const out = await api<{ token: string; address: string }>("/auth/verify", { body: { nonce: payload.nonce, signInResult: result.sign_in_result } });
    await setItem(K.session, out.token);
    await setItem(K.address, out.address);
    await setItem(K.mwa, result.auth_token);
    setToken(out.token); setSession(out.token); setAddress(out.address); setMwa(result.auth_token);
    registerPush().catch(() => {});
  }, []);

  // Disconnect: tell the wallet to forget this app, tell the server to end the session, clear local keys.
  const signOut = useCallback(async () => {
    const m = mwa;
    if (m) {
      try { await transact(async (wallet) => { await wallet.deauthorize({ auth_token: m }); }); } catch {}
    }
    try { await api("/auth/logout", { method: "POST", body: {} }); } catch {}
    await clear();
  }, [mwa, clear]);

  const value = useMemo(() => ({ ready, session, address, signIn, signOut, mwaAuthToken: mwa }), [ready, session, address, signIn, signOut, mwa]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
