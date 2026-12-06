import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from "react-native";
import Animated, { Easing, FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from "react-native-reanimated";
import Svg, { Circle, Defs, Ellipse, RadialGradient, Stop } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { C, F, J, NUM, R, type Jewel } from "../theme";
import { hLight, useReduceMotion } from "../hooks";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

/** Every pressable scales to 0.96 with a spring (damping 18, stiffness 260). */
export function Press({ onPress, onLongPress, children, style, haptic, disabled, label, hitSlop }: { onPress?: () => void; onLongPress?: () => void; children: React.ReactNode; style?: StyleProp<ViewStyle>; haptic?: boolean; disabled?: boolean; label?: string; hitSlop?: number }) {
  const rm = useReduceMotion();
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      hitSlop={hitSlop ?? 6}
      onPressIn={() => { if (!rm) s.value = withSpring(0.96, { damping: 18, stiffness: 260 }); }}
      onPressOut={() => { if (!rm) s.value = withSpring(1, { damping: 18, stiffness: 260 }); }}
      onPress={() => { if (haptic) hLight(); onPress?.(); }}
      onLongPress={onLongPress}
    >
      <Animated.View style={[a, style, disabled ? { opacity: 0.4 } : null]}>{children}</Animated.View>
    </Pressable>
  );
}

export const Txt = ({ children, style, size = 15, weight = "m", color = C.text, num, lines, selectable }: { selectable?: boolean; children: React.ReactNode; style?: StyleProp<TextStyle>; size?: number; weight?: "m" | "s" | "b"; color?: string; num?: boolean; lines?: number }) => (
  <Text numberOfLines={lines} selectable={selectable} style={[{ fontFamily: F[weight], fontSize: size, color, letterSpacing: size >= 28 ? 0.3 : 0.1 }, num ? NUM : null, style]}>{children}</Text>
);
export const Support = ({ children, style, size = 13 }: { children: React.ReactNode; style?: StyleProp<TextStyle>; size?: number }) => <Txt size={size} color={C.support} style={[{ lineHeight: size * 1.45 }, style]}>{children}</Txt>;
export const Title = ({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) => <Txt size={30} weight="b" style={[{ lineHeight: 36 }, style]}>{children}</Txt>;

/** Screen with safe area padding and room for the floating tab bar. */
export function Screen({ children, scroll = true, style, bottom = 110 }: { children: React.ReactNode; scroll?: boolean; style?: StyleProp<ViewStyle>; bottom?: number }) {
  const ins = useSafeAreaInsets();
  return <View style={[{ flex: 1, backgroundColor: C.canvas, paddingTop: ins.top + 8, paddingHorizontal: 18 }, style]}>{children}</View>;
}
export const useBottomPad = () => useSafeAreaInsets().bottom + 64 + 12 + 24;

export const Card = ({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[s.card, style]}>{children}</View>;

/** Glass pill button, 80px radius. Kinds: primary (brighter glass), ghost, danger (red label). */
export function Btn({ label, onPress, kind = "primary", busy, disabled, style, icon, small }: { label: string; onPress: () => void; kind?: "primary" | "ghost" | "danger"; busy?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>; icon?: IconName; small?: boolean }) {
  const fg = kind === "danger" ? C.down : C.text;
  const bg = kind === "primary" ? "rgba(255,255,255,0.16)" : C.lit;
  const bd = kind === "danger" ? "rgba(255,92,92,0.4)" : kind === "primary" ? "rgba(255,255,255,0.22)" : C.edge;
  return (
    <Press onPress={onPress} haptic={kind === "primary"} disabled={busy || disabled} label={label} style={[s.btn, { backgroundColor: bg, borderColor: bd, minHeight: small ? 44 : 52 }, style]}>
      {busy ? <ActivityIndicator color={fg} /> : (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
          <Txt weight="b" size={small ? 14 : 16} color={fg}>{label}</Txt>
        </View>
      )}
    </Press>
  );
}

export function Chip({ label, on, onPress, jewel }: { label: string; on?: boolean; onPress: () => void; jewel?: Jewel }) {
  const j = jewel ? J[jewel] : "#ffffff";
  return (
    <Press onPress={onPress} haptic label={label} style={[s.chip, on ? { backgroundColor: "rgba(255,255,255,0.14)", borderColor: j } : null]}>
      <Txt weight="s" size={14} color={on ? C.text : C.support}>{label}</Txt>
    </Press>
  );
}

export const Input = (p: TextInputProps & { pill?: boolean }) => (
  <TextInput placeholderTextColor={C.dim} autoCapitalize="none" autoCorrect={false} selectionColor="#ffffff" {...p} style={[s.input, p.pill ? { borderRadius: R.pill, paddingHorizontal: 20, height: 56 } : null, p.style]} />
);
export const ErrorText = ({ text }: { text: string }) => (text ? <View style={s.err} accessibilityRole="alert"><Txt size={13} color={C.down}>{text}</Txt></View> : null);
export const Attribution = () => <Support size={11} style={{ textAlign: "center", paddingVertical: 14 }}>Data from CoinGecko API. Scores and alerts are computed by Gecko Pocket.</Support>;

/** 64px jewel medallion: inset highlight, glow, one per feature header. */
export function Medallion({ jewel, icon, size = 64, glow = true }: { jewel: Jewel; icon: IconName; size?: number; glow?: boolean }) {
  const c = J[jewel];
  const id = useMemo(() => `m${jewel}${size}`, [jewel, size]);
  const pad = glow ? size * 0.5 : 0;
  const box = size + pad * 2;
  return (
    <View style={{ width: box, height: box, alignItems: "center", justifyContent: "center", margin: -pad }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={box} height={box} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id={`${id}g`} cx="50%" cy="50%" r="50%"><Stop offset="0.45" stopColor={c} stopOpacity="0.5" /><Stop offset="1" stopColor={c} stopOpacity="0" /></RadialGradient>
          <RadialGradient id={`${id}b`} cx="35%" cy="28%" r="85%"><Stop offset="0" stopColor="#ffffff" stopOpacity="0.55" /><Stop offset="0.35" stopColor={c} stopOpacity="1" /><Stop offset="1" stopColor={c} stopOpacity="0.85" /></RadialGradient>
        </Defs>
        {glow ? <Circle cx={box / 2} cy={box / 2} r={box / 2} fill={`url(#${id}g)`} /> : null}
        <Circle cx={box / 2} cy={box / 2} r={size / 2} fill={`url(#${id}b)`} />
        <Circle cx={box / 2} cy={box / 2} r={size / 2 - 1} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth={1} />
        <Ellipse cx={box / 2} cy={box / 2 - size * 0.28} rx={size * 0.3} ry={size * 0.14} fill="#ffffff" opacity={0.28} />
      </Svg>
      <Ionicons name={icon} size={size * 0.42} color="#ffffff" />
    </View>
  );
}

/** Small jewel ring around a round glass quick action. */
export function QuickAction({ icon, label, jewel, onPress }: { icon: IconName; label: string; jewel: Jewel; onPress: () => void }) {
  return (
    <Press onPress={onPress} haptic label={label} style={{ alignItems: "center", gap: 8, width: 76 }}>
      <View style={[s.quick, { borderColor: J[jewel] }]}><Ionicons name={icon} size={22} color="#fff" /></View>
      <Txt size={12} weight="s" color={C.support}>{label}</Txt>
    </Press>
  );
}

/** Shimmer skeleton row (1.2s loop). Still when reduce motion is on. */
export function Skeleton({ h = 56, w, r = 16 }: { h?: number; w?: number | `${number}%`; r?: number }) {
  const rm = useReduceMotion();
  const v = useSharedValue(0.35);
  useEffect(() => { if (!rm) v.value = withRepeat(withSequence(withTiming(0.8, { duration: 600 }), withTiming(0.35, { duration: 600 })), -1, false); else v.value = 0.5; }, [rm, v]);
  const a = useAnimatedStyle(() => ({ opacity: v.value }));
  return <Animated.View style={[{ height: h, width: w ?? "100%", borderRadius: r, backgroundColor: "rgba(255,255,255,0.08)" }, a]} />;
}
export const SkeletonList = ({ n = 5 }: { n?: number }) => <View style={{ gap: 12 }}>{Array.from({ length: n }, (_, i) => <Skeleton key={i} h={64} r={20} />)}</View>;

/** Row enter: FadeInDown with a 50ms stagger, first 10 rows only. */
export function Enter({ i, children, style }: { i: number; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const rm = useReduceMotion();
  if (rm || i >= 10) return <View style={style}>{children}</View>;
  return <Animated.View entering={FadeInDown.delay(i * 50).springify()} style={style}>{children}</Animated.View>;
}

/** Digits roll to the new value (columns of 0 to 9 sliding). */
export function RollingNumber({ text, size = 44, color = C.text }: { text: string; size?: number; color?: string }) {
  const rm = useReduceMotion();
  const lh = Math.round(size * 1.15);
  return (
    <View style={{ flexDirection: "row", height: lh, overflow: "hidden" }} accessible accessibilityLabel={text}>
      {[...text].map((ch, i) => (/\d/.test(ch) ? <Digit key={i + ":" + (text.length - i)} d={Number(ch)} size={size} lh={lh} color={color} rm={rm} delay={i * 30} /> : <Txt key={i} weight="b" size={size} color={color} num style={{ lineHeight: lh }}>{ch}</Txt>))}
    </View>
  );
}
function Digit({ d, size, lh, color, rm, delay }: { d: number; size: number; lh: number; color: string; rm: boolean; delay: number }) {
  const y = useSharedValue(rm ? -d * lh : 0);
  useEffect(() => { y.value = rm ? -d * lh : withDelay(delay, withTiming(-d * lh, { duration: 650, easing: Easing.bezier(0.22, 1, 0.36, 1) })); }, [d, lh, rm, delay, y]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <View style={{ height: lh, width: size * 0.56, overflow: "hidden" }}>
      <Animated.View style={a}>{Array.from({ length: 10 }, (_, k) => <Txt key={k} weight="b" size={size} color={color} num style={{ lineHeight: lh, height: lh, textAlign: "center" }}>{String(k)}</Txt>)}</Animated.View>
    </View>
  );
}

/** Word by word reveal: opacity and translateY 8, 1100ms, 80ms stagger. Instant with reduce motion. */
export function WordReveal({ lines, size = 36, delay = 300 }: { lines: string[]; size?: number; delay?: number }) {
  const rm = useReduceMotion();
  let k = 0;
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={lines.join(" ")}>
      {lines.map((ln, li) => (
        <View key={li} style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center" }}>
          {ln.split(" ").map((w, wi) => <Word key={wi} w={w + " "} i={k++} size={size} rm={rm} delay={delay} dim={li > 0 && li === lines.length - 1} />)}
        </View>
      ))}
    </View>
  );
}
function Word({ w, i, size, rm, delay, dim }: { w: string; i: number; size: number; rm: boolean; delay: number; dim?: boolean }) {
  const o = useSharedValue(rm ? 1 : 0);
  const y = useSharedValue(rm ? 0 : 8);
  useEffect(() => {
    if (rm) { o.value = 1; y.value = 0; return; }
    const cfg = { duration: 1100, easing: Easing.bezier(0.22, 1, 0.36, 1) };
    o.value = withDelay(delay + i * 80, withTiming(1, cfg));
    y.value = withDelay(delay + i * 80, withTiming(0, cfg));
  }, [rm, i, delay, o, y]);
  const a = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ translateY: y.value }] }));
  return <Animated.View style={a}><Txt weight="b" size={size} color={dim ? C.support : C.text} style={{ lineHeight: size * 1.15 }}>{w}</Txt></Animated.View>;
}

const s = StyleSheet.create({
  card: { backgroundColor: C.lit, borderRadius: R.card, padding: 18, borderWidth: 1, borderColor: C.edge },
  btn: { borderRadius: R.pill, borderWidth: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 22 },
  chip: { minHeight: 44, paddingHorizontal: 16, borderRadius: R.pill, borderWidth: 1, borderColor: C.edge, backgroundColor: C.lit, alignItems: "center", justifyContent: "center" },
  input: { height: 52, borderRadius: 16, borderWidth: 1, borderColor: C.edge, backgroundColor: C.lit, color: C.text, paddingHorizontal: 14, fontSize: 16, fontFamily: F.m },
  err: { borderWidth: 1, borderColor: "rgba(255,92,92,0.4)", backgroundColor: "rgba(255,92,92,0.08)", borderRadius: 16, padding: 12, marginVertical: 8 },
  quick: { width: 56, height: 56, borderRadius: 28, borderWidth: 1.5, backgroundColor: C.lit, alignItems: "center", justifyContent: "center" },
});
