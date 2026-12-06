import React, { useCallback, useMemo, useState } from "react";
import { Alert, FlatList, Image, RefreshControl, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { useAuth } from "../../src/auth";
import { Attribution, Card, Enter, ErrorText, Medallion, Press, QuickAction, RollingNumber, Screen, SkeletonList, Support, Txt, useBottomPad } from "../../src/components/ui";
import { TokenSearch, type Found } from "../../src/components/TokenSearch";
import { C, J, tone } from "../../src/theme";
import { hLight } from "../../src/hooks";
import { pct, short, usd } from "../../src/lib/format";

type Item = { mint: string; symbol: string; name: string; image: string | null; price: number | null; change24h: number | null; liquidityUsd: number | null };

export default function Home() {
  const router = useRouter();
  const { address } = useAuth();
  const pad = useBottomPad();
  const [items, setItems] = useState<Item[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const load = useCallback(async (haptic = false) => {
    setBusy(true); setErr("");
    try { setItems((await api<{ items: Item[] }>("/watch")).items); if (haptic) hLight(); } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }, []);
  useFocusEffect(useCallback(() => { load(); const t = setInterval(load, 45000); return () => clearInterval(t); }, [load]));

  async function add(t: Found) { try { await api("/watch", { body: { mint: t.mint } }); load(); } catch (e: any) { setErr(e.message); } }
  const remove = (it: Item) => Alert.alert(`Remove ${it.symbol}?`, "It stops showing here. Alerts on it stay until you delete them.", [{ text: "Cancel", style: "cancel" }, { text: "Remove", style: "destructive", onPress: async () => { await api(`/watch/${it.mint}`, { method: "DELETE" }).catch(() => {}); load(); } }]);

  // The big figure is the average 24h move across the watchlist. There is no wallet balance in the data.
  const avg = useMemo(() => {
    const v = (items || []).map((i) => i.change24h).filter((x): x is number => x !== null);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  }, [items]);

  return (
    <Screen>
      <FlatList
        data={items || []}
        keyExtractor={(i) => i.mint}
        contentContainerStyle={{ paddingBottom: pad }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={busy && !!items} onRefresh={() => load(true)} tintColor={J.blue} colors={[J.blue, J.violet, J.amber, J.teal]} progressBackgroundColor="#1f1f1f" />}
        ListHeaderComponent={
          <View style={{ gap: 22, paddingBottom: 12 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: C.lit, borderRadius: 80, borderWidth: 1, borderColor: C.edge, paddingRight: 16, paddingLeft: 6, minHeight: 44 }}>
                <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: J.blue, alignItems: "center", justifyContent: "center" }}><Ionicons name="person" size={16} color="#fff" /></View>
                <Txt size={14} weight="s">{address ? short(address) : "Wallet"}</Txt>
              </View>
              <Press onPress={() => router.navigate("/scan")} haptic label="Scan a token" style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.lit, borderWidth: 1, borderColor: C.edge, alignItems: "center", justifyContent: "center" }}>
                <Ionicons name="scan" size={22} color={J.amber} />
              </Press>
            </View>

            <View style={{ alignItems: "center", gap: 6, paddingVertical: 8 }}>
              <Support size={13}>Watchlist, average 24h move</Support>
              {avg === null ? <Txt size={44} weight="b" color={C.dim}>{items ? "—" : " "}</Txt> : <RollingNumber text={pct(avg)} size={44} />}
              <Txt size={14} weight="s" color={tone(avg)} num>{items ? `${items.length} token${items.length === 1 ? "" : "s"} watched` : ""}</Txt>
            </View>

            <View style={{ flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 4 }}>
              <QuickAction icon="swap-horizontal" label="Swap" jewel="blue" onPress={() => router.navigate("/scan")} />
              <QuickAction icon="scan" label="Scan" jewel="amber" onPress={() => router.navigate("/scan")} />
              <QuickAction icon="stats-chart" label="Stocks" jewel="violet" onPress={() => router.navigate("/stocks")} />
              <QuickAction icon="notifications" label="Alerts" jewel="teal" onPress={() => router.navigate("/alerts")} />
            </View>

            <Card style={{ padding: 14 }}><TokenSearch onPick={add} placeholder="Add a token to watch" /></Card>
            <ErrorText text={err} />
            <Txt size={18} weight="b">Watching</Txt>
            {!items ? <SkeletonList n={4} /> : null}
          </View>
        }
        ListEmptyComponent={items ? (
          <View style={{ alignItems: "center", gap: 12, marginTop: 24 }}><Medallion jewel="blue" icon="eye-outline" /><Support style={{ textAlign: "center", marginTop: 8 }}>Nothing watched yet. Search above to add a token.</Support></View>
        ) : undefined}
        ListFooterComponent={<Attribution />}
        renderItem={({ item, index }) => (
          <Enter i={index}>
            <Press onPress={() => router.navigate("/scan")} onLongPress={() => remove(item)} label={`${item.symbol}, long press to remove`} style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 68, paddingVertical: 8 }}>
              {item.image ? <Image source={{ uri: item.image }} style={{ width: 44, height: 44, borderRadius: 22 }} /> : <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.1)" }} />}
              <View style={{ flex: 1 }}><Txt weight="b" size={17}>{item.symbol}</Txt><Support>{item.name} · liq {usd(item.liquidityUsd, true)}</Support></View>
              <View style={{ alignItems: "flex-end" }}><Txt weight="b" size={16} num>{usd(item.price)}</Txt><Txt weight="s" size={14} color={tone(item.change24h)} num>{pct(item.change24h)}</Txt></View>
            </Press>
          </Enter>
        )}
      />
    </Screen>
  );
}
