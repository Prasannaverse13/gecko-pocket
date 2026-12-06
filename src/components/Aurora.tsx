import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import Svg, { Defs, Ellipse, RadialGradient, Stop } from "react-native-svg";
import { J } from "../theme";
import { useReduceMotion } from "../hooks";

/** Low aurora rising from the bottom: violet left, amber center, teal right. Breathes on an 8s opacity loop. */
export function Aurora({ height = 360 }: { height?: number }) {
  const rm = useReduceMotion();
  const o = useSharedValue(0.85);
  useEffect(() => {
    if (rm) { o.value = 0.85; return; }
    o.value = withRepeat(withSequence(withTiming(0.45, { duration: 4000, easing: Easing.inOut(Easing.quad) }), withTiming(0.95, { duration: 4000, easing: Easing.inOut(Easing.quad) })), -1, false);
  }, [rm, o]);
  const a = useAnimatedStyle(() => ({ opacity: o.value }));
  const blob = (id: string, c: string) => (
    <RadialGradient id={id} cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor={c} stopOpacity="0.85" /><Stop offset="0.55" stopColor={c} stopOpacity="0.25" /><Stop offset="1" stopColor={c} stopOpacity="0" /></RadialGradient>
  );
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { justifyContent: "flex-end" }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[{ height, width: "100%" }, a]}>
        <Svg width="100%" height="100%" viewBox="0 0 400 360" preserveAspectRatio="none">
          <Defs>{blob("av", J.violet)}{blob("aa", J.amber)}{blob("at", J.teal)}</Defs>
          <Ellipse cx="50" cy="350" rx="190" ry="210" fill="url(#av)" />
          <Ellipse cx="200" cy="375" rx="170" ry="170" fill="url(#aa)" />
          <Ellipse cx="350" cy="350" rx="190" ry="210" fill="url(#at)" />
        </Svg>
      </Animated.View>
    </View>
  );
}
