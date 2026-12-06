import React, { useCallback, useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { useAuth } from "../../src/auth";
import { signAndSend } from "../../src/swap";
import { Attribution, Btn, Card, Chip, Enter, ErrorText, Medallion, Skeleton, Support, Txt, useBottomPad } from "../../src/components/ui";
import { TokenSearch, type Found } from "../../src/components/TokenSearch";
import { C, J } from "../../src/theme";
import { hSuccess, hWarn } from "../../src/hooks";
import { usd } from "../../src/lib/format";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Check = { id: string; label: string; status: "pass" | "warn" | "fail" | "info"; detail: string; points: number };
type Report = { mint: string; name: string; symbol: string; priceUsd: number | null; liquidityUsd: number | null; score: number; verdict: "ok" | "caution" | "danger"; headline: string; checks: Check[]; gaps: string[] };
type Recent = { mint: string; symbol: string };
const WORD = { ok: "Looks OK", caution: "Caution", danger: "Danger" } as const;
const VICON = { ok: "checkmark", caution: "alert", danger: "close" } as const;
const MARK = { pass: "checkmark-circle", warn: "alert-circle", fail: "close-circle", info: "information-circle" } as const;
const RECENT_KEY = "gp.recent";

export default function Scan() {
  const { mwaAuthToken } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{ mint?: string; t?: string }>();
  const ins = useSafeAreaInsets();
  const pad = useBottomPad();
  const [r, setR] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);
  const [buying, setBuying] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState("");
  const [recent, setRecent] = useState<Recent[]>([]);
  useEffect(() => { SecureStore.getItemAsync(RECENT_KEY).then((v) => v && setRecent(JSON.parse(v))).catch(() => {}); }, []);

  const scan = useCallback(async (t: { mint: string; symbol?: string }) => {
    setBusy(true); setErr(""); setR(null); setDone("");
    try {
      const rep = (await api<{ report: Report }>(`/scan/${t.mint}`)).report;
      setR(rep);
      if (rep.verdict !== "ok") hWarn();
      const next = [{ mint: rep.mint, symbol: rep.symbol }, ...recent.filter((x) => x.mint !== rep.mint)].slice(0, 8);
      setRecent(next);
      SecureStore.setItemAsync(RECENT_KEY, JSON.stringify(next)).catch(() => {});
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }, [recent]);

  // Opened from the QR camera screen with ?mint=<address>.
  useEffect(() => { if (params.mint) scan({ mint: String(params.mint) }); }, [params.mint, params.t]); // eslint-disable-line react-hooks/exhaustive-deps

  async function buy(sol: number) {
    if (!r) return;
    setBuying(true); setErr(""); setDone("");
    try {
      const b = await api<{ transaction: string; message: string }>("/swap/build", { body: { mint: r.mint, sol } });
      const sig = await signAndSend(b.transaction, mwaAuthToken);
      hSuccess();
      setDone(`Sent. Signature ${sig.slice(0, 12)}…`);
    } catch (e: any) { setErr(String(e?.message || e).includes("Cancel") ? "Cancelled in wallet." : e.message); } finally { setBuying(false); }
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.canvas }} contentContainerStyle={{ paddingTop: ins.top + 8, paddingHorizontal: 18, paddingBottom: pad, gap: 16 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14, marginTop: 6 }}>
        <Medallion jewel="amber" icon="scan" />
        <View style={{ flex: 1 }}><Txt size={28} weight="b" style={{ lineHeight: 32 }}>Check before you buy.</Txt></View>
      </View>
      <TokenSearch onPick={scan} placeholder="Token name, symbol or mint" />
      <Btn label="Scan a QR code" kind="ghost" small onPress={() => router.push("/qr")} />
      {recent.length > 0 && !r && !busy ? (
        <View style={{ gap: 8 }}>
          <Txt size={14} weight="s" color={C.support}>Recent scans</Txt>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{recent.map((x) => <Chip key={x.mint} jewel="amber" label={x.symbol} onPress={() => scan(x)} />)}</View>
        </View>
      ) : null}
      {busy ? <View style={{ gap: 12 }}><Skeleton h={150} r={24} /><Skeleton h={220} r={24} /></View> : null}
      <ErrorText text={err} />
      {r ? (
        <View style={{ gap: 12 }}>
          <Enter i={0}>
            <Card style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
              <Medallion jewel="amber" icon={VICON[r.verdict]} />
              <View style={{ flex: 1, gap: 2 }}>
                <View style={{ flexDirection: "row", alignItems: "baseline", gap: 6 }}><Txt size={44} weight="b" num>{r.score}</Txt><Txt size={14} color={C.support}>/100</Txt></View>
                <Txt size={20} weight="b">{WORD[r.verdict]}</Txt>
              </View>
            </Card>
          </Enter>
          <Enter i={1}><Support size={14}>{r.headline}</Support><Support style={{ marginTop: 4 }}>{r.name} · {usd(r.priceUsd)} · liq {usd(r.liquidityUsd, true)}</Support></Enter>
          <Enter i={2}>
            <Card style={{ gap: 4 }}>
              {r.checks.map((c) => (
                <View key={c.id} style={{ flexDirection: "row", gap: 12, paddingVertical: 8, alignItems: "flex-start" }}>
                  <Ionicons name={MARK[c.status]} size={20} color={c.status === "pass" ? "#ffffff" : c.status === "info" ? C.dim : J.amber} />
                  <View style={{ flex: 1 }}><Txt weight="s" size={15}>{c.label}</Txt><Support>{c.detail}</Support></View>
                </View>
              ))}
            </Card>
          </Enter>
          {r.verdict === "danger" ? <Support>Buying is turned off for dangerous tokens.</Support> : (
            <View style={{ flexDirection: "row", gap: 10 }}>
              {[0.05, 0.1, 0.5].map((v) => <Btn key={v} label={`Buy ${v} SOL`} small kind={v === 0.1 ? "primary" : "ghost"} onPress={() => buy(v)} busy={buying} style={{ flex: 1, paddingHorizontal: 8 }} />)}
            </View>
          )}
          {done ? <Txt size={14} color={C.up}>{done}</Txt> : null}
        </View>
      ) : null}
      <Attribution />
    </ScrollView>
  );
}
