import "../src/polyfills";
import React, { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useFonts, Nunito_500Medium, Nunito_600SemiBold, Nunito_700Bold } from "@expo-google-fonts/nunito";
import { AuthProvider, useAuth } from "../src/auth";
import { C } from "../src/theme";

// Wallet only: no session means the sign in screen. Everything else sits behind it.
function Gate() {
  const { ready, session } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  useEffect(() => {
    if (!ready) return;
    const onSignIn = segments[0] === "signin";
    if (!session && !onSignIn) router.replace("/signin");
    if (session && onSignIn) router.replace("/");
  }, [ready, session, segments, router]);
  if (!ready) return <View style={{ flex: 1, backgroundColor: C.canvas, justifyContent: "center" }}><ActivityIndicator color="#fff" /></View>;
  return (
    <Stack screenOptions={{ headerShown: false, animation: "fade_from_bottom", contentStyle: { backgroundColor: C.canvas } }}>
      <Stack.Screen name="signin" options={{ animation: "fade" }} />
      <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
      <Stack.Screen name="qr" options={{ presentation: "fullScreenModal", animation: "slide_from_bottom" }} />
    </Stack>
  );
}

export default function Root() {
  const [loaded] = useFonts({ Nunito_500Medium, Nunito_600SemiBold, Nunito_700Bold });
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="light" />
        {loaded ? <Gate /> : <View style={{ flex: 1, backgroundColor: C.canvas }} />}
      </AuthProvider>
    </SafeAreaProvider>
  );
}
