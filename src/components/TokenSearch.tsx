import React, { useEffect, useRef, useState } from "react";
import { Image, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../api";
import { C } from "../theme";
import { Input, Press, Support, Txt } from "./ui";
import { usd } from "../lib/format";

export type Found = { mint: string; symbol: string; name: string; image: string | null; liquidityUsd: number | null };

export function TokenSearch({ onPick, placeholder = "Name, symbol or mint" }: { onPick: (t: Found) => void; placeholder?: string }) {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<Found[]>([]);
  const [busy, setBusy] = useState(false);
  const seq = useRef(0);
  useEffect(() => {
    if (q.trim().length < 2) { setRows([]); return; }
    const id = ++seq.current;
    const t = setTimeout(async () => {
      setBusy(true);
      try { const r = await api<{ results: Found[] }>(`/search?q=${encodeURIComponent(q.trim())}`); if (id === seq.current) setRows(r.results); } catch { if (id === seq.current) setRows([]); } finally { if (id === seq.current) setBusy(false); }
    }, 300);
    return () => clearTimeout(t);
  }, [q]);
  return (
    <View>
      <View style={{ justifyContent: "center" }}>
        <Input pill value={q} onChangeText={setQ} placeholder={placeholder} style={{ paddingLeft: 48 }} accessibilityLabel={placeholder} />
        <View style={{ position: "absolute", left: 18 }} pointerEvents="none"><Ionicons name="search" size={20} color={C.support} /></View>
      </View>
      {busy ? <Support style={{ marginTop: 8, marginLeft: 8 }}>Searching…</Support> : null}
      {rows.map((t) => (
        <Press key={t.mint} onPress={() => { onPick(t); setQ(""); setRows([]); }} haptic label={`${t.symbol} ${t.name}`} style={{ flexDirection: "row", alignItems: "center", minHeight: 56, gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.edge }}>
          {t.image ? <Image source={{ uri: t.image }} style={{ width: 36, height: 36, borderRadius: 18 }} /> : <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.1)" }} />}
          <View style={{ flex: 1 }}><Txt weight="b" size={16}>{t.symbol}</Txt><Support>{t.name}</Support></View>
          <Support size={12}>{t.liquidityUsd ? usd(t.liquidityUsd, true) + " liq" : ""}</Support>
        </Press>
      ))}
    </View>
  );
}
