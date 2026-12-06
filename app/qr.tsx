import React, { useRef, useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Btn, Support, Txt } from "../src/components/ui";
import { addressFromQr } from "../src/lib/qr";
import { hWarn } from "../src/hooks";
import { C } from "../src/theme";

// Phone only: scan a QR code of a token mint or wallet address, then open the Scan screen for it.
export default function QrScan() {
  const router = useRouter();
  const ins = useSafeAreaInsets();
  const [perm, ask] = useCameraPermissions();
  const [msg, setMsg] = useState("");
  const done = useRef(false);

  function onCode(data: string) {
    if (done.current) return;
    const mint = addressFromQr(data);
    if (!mint) { setMsg("That QR code does not contain a Solana address."); hWarn(); return; }
    done.current = true;
    router.replace({ pathname: "/scan", params: { mint, t: String(Date.now()) } });
  }

  if (!perm) return <View style={{ flex: 1, backgroundColor: C.canvas }} />;
  if (!perm.granted) {
    return (
      <View style={{ flex: 1, backgroundColor: C.canvas, padding: 24, paddingTop: ins.top + 24, gap: 16, justifyContent: "center" }}>
        <Txt size={24} weight="b">Camera access</Txt>
        <Support>Gecko Pocket needs the camera to read a QR code of a token mint or wallet address.</Support>
        <Btn label="Allow camera" onPress={() => ask()} />
        <Btn label="Cancel" kind="ghost" onPress={() => router.back()} />
      </View>
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: ["qr"] }} onBarcodeScanned={(e) => onCode(e.data)} />
      <View style={{ position: "absolute", left: 18, right: 18, bottom: ins.bottom + 24, gap: 12 }}>
        <Txt size={18} weight="b" style={{ textAlign: "center" }}>Point at a token mint or wallet QR</Txt>
        {msg ? <Support style={{ textAlign: "center" }}>{msg}</Support> : null}
        <Btn label="Cancel" kind="ghost" onPress={() => router.back()} />
      </View>
    </View>
  );
}
