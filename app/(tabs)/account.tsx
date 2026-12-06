import React, { useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../src/auth";
import { registerPush } from "../../src/push";
import { Attribution, Btn, Card, ErrorText, Support, Txt, useBottomPad } from "../../src/components/ui";
import { C } from "../../src/theme";
import { hSuccess } from "../../src/hooks";

const Row = ({ k, v }: { k: string; v: string }) => (
  <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.edge }}>
    <Support size={14}>{k}</Support><Txt size={14} weight="s" style={{ flexShrink: 1, textAlign: "right" }}>{v}</Txt>
  </View>
);

export default function Account() {
  const { address, signOut } = useAuth();
  const ins = useSafeAreaInsets();
  const pad = useBottomPad();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  async function push() {
    setErr(""); setMsg("");
    try { const t = await registerPush(); if (t) hSuccess(); setMsg(t ? "Push is on for this phone." : "Push is off. Allow notifications in Android settings."); } catch (e: any) { setErr(e.message); }
  }
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.canvas }} contentContainerStyle={{ paddingTop: ins.top + 8, paddingHorizontal: 18, paddingBottom: pad, gap: 16 }} showsVerticalScrollIndicator={false}>
      <Txt size={30} weight="b" style={{ marginTop: 6 }}>Account</Txt>
      <Card>
        <Txt size={14} weight="s" color={C.support}>Wallet</Txt>
        <Txt selectable size={13} style={{ marginTop: 6, fontFamily: "monospace" }}>{address}</Txt>
        <View style={{ height: 10 }} />
        <Row k="Network" v="Solana mainnet" />
        <Row k="Sign in" v="Mobile Wallet Adapter" />
      </Card>
      <Card style={{ gap: 10 }}>
        <Txt size={14} weight="s" color={C.support}>Notifications</Txt>
        <Support>Alerts arrive as push notifications on this phone.</Support>
        <Btn label="Turn on push alerts" kind="ghost" icon="notifications-outline" onPress={push} />
        {msg ? <Txt size={13} color={C.up}>{msg}</Txt> : null}
        <ErrorText text={err} />
      </Card>
      <Btn label="Disconnect wallet" kind="danger" icon="log-out-outline" busy={busy} onPress={async () => { setBusy(true); await signOut(); setBusy(false); }} />
      <Attribution />
    </ScrollView>
  );
}
