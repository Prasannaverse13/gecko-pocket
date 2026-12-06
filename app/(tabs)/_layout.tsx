import React from "react";
import { View } from "react-native";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { Press, Txt } from "../../src/components/ui";
import { C, J } from "../../src/theme";

type IconName = React.ComponentProps<typeof Ionicons>["name"];
const TABS: Record<string, { label: string; icon: IconName; color: string }> = {
  index: { label: "Home", icon: "home", color: J.blue },
  scan: { label: "Scan", icon: "scan", color: J.amber },
  stocks: { label: "Stocks", icon: "stats-chart", color: J.violet },
  alerts: { label: "Alerts", icon: "notifications", color: J.teal },
  account: { label: "Account", icon: "person", color: "#ffffff" },
};

// Floating glass bar: 64px tall, 24px radius, 12px above the bottom inset. Active icon takes its jewel color and a glow dot.
type BarProps = { state: { index: number; routes: { key: string; name: string }[] }; navigation: { emit: (e: any) => { defaultPrevented?: boolean }; navigate: (name: string) => void } };
function Bar({ state, navigation }: BarProps) {
  const ins = useSafeAreaInsets();
  return (
    <View style={{ position: "absolute", left: 16, right: 16, bottom: ins.bottom + 12, height: 64, borderRadius: 24, backgroundColor: "rgba(31,31,31,0.96)", borderWidth: 1, borderColor: C.edge, flexDirection: "row", alignItems: "center", paddingHorizontal: 6 }}>
      {state.routes.map((r, i) => {
        const t = TABS[r.name];
        if (!t) return null;
        const focused = state.index === i;
        return (
          <View key={r.key} style={{ flex: 1 }}>
            <Press
              label={t.label}
              onPress={() => { Haptics.selectionAsync().catch(() => {}); const e = navigation.emit({ type: "tabPress", target: r.key, canPreventDefault: true }); if (!focused && !e.defaultPrevented) navigation.navigate(r.name); }}
              style={{ minHeight: 52, alignItems: "center", justifyContent: "center", gap: 2 }}
            >
              <Ionicons name={t.icon} size={22} color={focused ? t.color : C.dim} />
              <Txt size={10} weight="s" color={focused ? C.text : C.dim}>{t.label}</Txt>
              {focused ? <View style={{ position: "absolute", top: 2, width: 5, height: 5, borderRadius: 3, backgroundColor: t.color, shadowColor: t.color, shadowOpacity: 1, shadowRadius: 6, elevation: 6 }} /> : null}
            </Press>
          </View>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={(p: any) => <Bar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.canvas } }}>
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="scan" options={{ title: "Scan" }} />
      <Tabs.Screen name="stocks" options={{ title: "Stocks" }} />
      <Tabs.Screen name="alerts" options={{ title: "Alerts" }} />
      <Tabs.Screen name="account" options={{ title: "Account" }} />
    </Tabs>
  );
}
