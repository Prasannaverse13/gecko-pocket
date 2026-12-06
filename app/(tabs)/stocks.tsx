import React, { useCallback, useMemo, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { api } from "../../src/api";
import { Attribution, Chip, Enter, ErrorText, Medallion, Screen, SkeletonList, Support, Txt, useBottomPad } from "../../src/components/ui";
import { C, J, tone } from "../../src/theme";
import { pct, usd } from "../../src/lib/format";

type Row = { id: string; ticker: string; name: string; price: number | null; sinceClosePct: number | null; spreadPct: number | null; liquidityUsd: number | null };
type Board = { rows: Row[]; open: boolean; closeAt: string };
type Filter = "all" | "premium" | "discount";

export default function Stocks() {
  const pad = useBottomPad();
  const [b, setB] = useState<Board | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [f, setF] = useState<Filter>("all");
  const load = useCallback(async () => { setBusy(true); setErr(""); try { setB(await api<Board>("/stocks")); } catch (e: any) { setErr(e.message); } finally { setBusy(false); } }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const rows = useMemo(() => (b?.rows || []).filter((r) => f === "all" ? true : f === "premium" ? (r.spreadPct ?? 0) > 0 : (r.spreadPct ?? 0) < 0), [b, f]);
  return (
    <Screen>
      <FlatList
        data={rows}
        keyExtractor={(r) => r.id}
        contentContainerStyle={{ paddingBottom: pad }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={busy && !!b} onRefresh={load} tintColor={J.violet} colors={[J.violet, J.blue, J.amber]} progressBackgroundColor="#1f1f1f" />}
        ListHeaderComponent={
          <View style={{ gap: 14, paddingBottom: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 14, marginTop: 6 }}>
              <Medallion jewel="violet" icon="stats-chart" />
              <View style={{ flex: 1 }}>
                <Txt size={26} weight="b" style={{ lineHeight: 30 }}>{b ? (b.open ? "US market open." : "US market shut.") : "Tokenized stocks"}</Txt>
                <Support>Solana keeps trading. Move since the last 4pm New York close.</Support>
              </View>
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {(["all", "premium", "discount"] as const).map((k) => <Chip key={k} jewel="violet" label={k === "all" ? "All" : k === "premium" ? "Premium" : "Discount"} on={f === k} onPress={() => setF(k)} />)}
            </View>
            <ErrorText text={err} />
            {!b && !err ? <SkeletonList n={6} /> : null}
          </View>
        }
        ListEmptyComponent={b ? <Support style={{ textAlign: "center", marginTop: 24 }}>No stocks match this filter.</Support> : undefined}
        ListFooterComponent={<Attribution />}
        renderItem={({ item, index }) => (
          <Enter i={index}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 68, paddingVertical: 8 }}>
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: "rgba(166,21,212,0.18)", borderWidth: 1, borderColor: J.violet, alignItems: "center", justifyContent: "center" }}><Txt size={11} weight="b">{item.ticker.slice(0, 4)}</Txt></View>
              <View style={{ flex: 1 }}><Txt weight="b" size={17}>{item.ticker}</Txt><Support>{item.name} · liq {usd(item.liquidityUsd, true)}</Support></View>
              <View style={{ alignItems: "flex-end", gap: 4 }}>
                <Txt weight="b" size={16} num>{usd(item.price)}</Txt>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Txt weight="s" size={13} color={tone(item.sinceClosePct)} num>{pct(item.sinceClosePct)}</Txt>
                  {item.spreadPct !== null ? <View style={{ borderRadius: 80, paddingHorizontal: 8, paddingVertical: 2, backgroundColor: item.spreadPct >= 0 ? "rgba(47,210,122,0.14)" : "rgba(255,92,92,0.14)" }}><Txt weight="s" size={11} color={tone(item.spreadPct)} num>gap {pct(item.spreadPct)}</Txt></View> : null}
                </View>
              </View>
            </View>
            <View style={{ height: 1, backgroundColor: C.edge }} />
          </Enter>
        )}
      />
    </Screen>
  );
}
