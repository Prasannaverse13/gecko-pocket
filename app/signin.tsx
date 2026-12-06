import React, { useState } from "react";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../src/auth";
import { Aurora } from "../src/components/Aurora";
import { Emblem } from "../src/components/Emblem";
import { Attribution, Btn, ErrorText, Support, WordReveal } from "../src/components/ui";
import { C } from "../src/theme";
import { hWarn } from "../src/hooks";

// Sign in theater: emblem with a blue bloom, a three line promise revealed word by word, one glass pill, a low aurora.
export default function SignIn() {
  const { signIn } = useAuth();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function go() {
    setBusy(true); setErr("");
    try { await signIn(); } catch (e: any) { hWarn(); setErr(String(e?.message || e).includes("CancellationException") ? "Sign in cancelled." : e?.message || "Sign in failed."); } finally { setBusy(false); }
  }
  return (
    <View style={{ flex: 1, backgroundColor: C.canvas }}>
      <Aurora height={420} />
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ flex: 1, paddingHorizontal: 24, alignItems: "center", justifyContent: "space-between", paddingTop: 56 }}>
          <View style={{ alignItems: "center", gap: 36 }}>
            <Emblem size={72} />
            <WordReveal lines={["Your tokens,", "watched for you,", "around the clock."]} size={36} />
            <Support size={14} style={{ textAlign: "center", maxWidth: 320 }}>Price and liquidity alerts, a safety scan and tokenized stocks, built on the CoinGecko API for Solana Seeker.</Support>
          </View>
          <View style={{ width: "100%", gap: 8, paddingBottom: 12 }}>
            <Btn label="Connect wallet" icon="wallet-outline" onPress={go} busy={busy} />
            <ErrorText text={err} />
            <Support size={12} style={{ textAlign: "center" }}>You sign one message in your wallet app. No password, no email.</Support>
            <Attribution />
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}
