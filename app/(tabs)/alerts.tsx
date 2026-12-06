import React, { useCallback, useState } from "react";
import { Alert, FlatList, Switch, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { api } from "../../src/api";
import { Attribution, Btn, Card, Chip, Enter, ErrorText, Input, Medallion, Screen, SkeletonList, Support, Txt, useBottomPad } from "../../src/components/ui";
import { TokenSearch, type Found } from "../../src/components/TokenSearch";
import { C, J } from "../../src/theme";
import { hSuccess } from "../../src/hooks";
import { usd } from "../../src/lib/format";

type A = { id: string; mint: string; symbol: string; kind: "price_above" | "price_below" | "liquidity_below" | "move_pct"; value: number; firedAt: number | null };
const KINDS = [["price_above", "Price above"], ["price_below", "Price below"], ["liquidity_below", "Liquidity below"], ["move_pct", "24h move over %"]] as const;
const label = (a: A) => `${KINDS.find((k) => k[0] === a.kind)?.[1]} ${a.kind === "move_pct" ? a.value + "%" : usd(a.value, true)}`;

export default function Alerts() {
  const pad = useBottomPad();
  const [list, setList] = useState<A[] | null>(null);
  const [tok, setTok] = useState<Found | null>(null);
  const [kind, setKind] = useState<A["kind"]>("price_above");
  const [val, setVal] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => { try { setList((await api<{ alerts: A[] }>("/alerts")).alerts); } catch (e: any) { setErr(e.message); setList((l) => l || []); } }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function create() {
    setErr("");
    const v = Number(val);
    if (!tok) return setErr("Pick a token first.");
    if (!(v > 0)) return setErr("Enter a number above 0.");
    setBusy(true);
    try { await api("/alerts", { body: { mint: tok.mint, symbol: tok.symbol, kind, value: v } }); hSuccess(); setTok(null); setVal(""); load(); } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  // The server only creates and deletes rules, so switching a rule off deletes it after a confirm.
  const turnOff = (a: A) => Alert.alert("Turn off this alert?", `${a.symbol}: ${label(a)}. The rule is deleted. You can create it again.`, [{ text: "Keep on", style: "cancel" }, { text: "Turn off", style: "destructive", onPress: async () => { await api(`/alerts/${a.id}`, { method: "DELETE" }).catch(() => {}); load(); } }]);

  return (
    <Screen>
      <FlatList
        data={list || []}
        keyExtractor={(a) => a.id}
        contentContainerStyle={{ paddingBottom: pad }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={{ gap: 14, paddingBottom: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 14, marginTop: 6 }}>
              <Medallion jewel="teal" icon="notifications" />
              <View style={{ flex: 1 }}><Txt size={28} weight="b" style={{ lineHeight: 32 }}>A push when the data moves.</Txt></View>
            </View>
            <Card style={{ gap: 12 }}>
              {tok ? (
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><Txt weight="b" size={18}>{tok.symbol}</Txt><Btn label="Change" kind="ghost" small onPress={() => setTok(null)} /></View>
              ) : <TokenSearch onPick={setTok} placeholder="Token for the alert" />}
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{KINDS.map(([k, l]) => <Chip key={k} jewel="teal" label={l} on={kind === k} onPress={() => setKind(k)} />)}</View>
              <Input value={val} onChangeText={setVal} keyboardType="decimal-pad" placeholder={kind === "move_pct" ? "Percent, for example 15" : "USD value"} accessibilityLabel="Alert value" />
              <Btn label="Create alert" onPress={create} busy={busy} />
              <ErrorText text={err} />
            </Card>
            <Txt size={18} weight="b">Your rules</Txt>
            {!list ? <SkeletonList n={3} /> : null}
          </View>
        }
        ListEmptyComponent={list ? (
          <View style={{ alignItems: "center", gap: 12, marginTop: 16 }}><Medallion jewel="teal" icon="notifications-outline" size={72} /><Support style={{ textAlign: "center", marginTop: 10, maxWidth: 280 }}>No alerts yet. The server checks CoinGecko every minute and sends a push to this phone.</Support></View>
        ) : undefined}
        ListFooterComponent={<Attribution />}
        renderItem={({ item, index }) => (
          <Enter i={index}>
            <View style={{ flexDirection: "row", alignItems: "center", minHeight: 68, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.edge }}>
              <View style={{ flex: 1 }}><Txt weight="b" size={17}>{item.symbol}</Txt><Support>{label(item)}{item.firedAt ? " · fired" : ""}</Support></View>
              <Switch value onValueChange={() => turnOff(item)} trackColor={{ false: "#333", true: J.teal }} thumbColor="#ffffff" accessibilityLabel={`${item.symbol} alert on`} />
            </View>
          </Enter>
        )}
      />
    </Screen>
  );
}
