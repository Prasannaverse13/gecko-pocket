import React from "react";
import { View } from "react-native";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import { J, R } from "../theme";
import { Txt } from "./ui";

/** App emblem: 16px radius tile with a blue bloom behind it. */
export function Emblem({ size = 72 }: { size?: number }) {
  const box = size * 2.6;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={box} height={box} style={{ position: "absolute" }}>
        <Defs><RadialGradient id="bloom" cx="50%" cy="50%" r="50%"><Stop offset="0.2" stopColor={J.blue} stopOpacity="0.75" /><Stop offset="1" stopColor={J.blue} stopOpacity="0" /></RadialGradient></Defs>
        <Circle cx={box / 2} cy={box / 2} r={box / 2} fill="url(#bloom)" />
      </Svg>
      <View style={{ width: size, height: size, borderRadius: R.emblem, backgroundColor: "#1b1b1b", borderWidth: 1, borderColor: "rgba(255,255,255,0.18)", alignItems: "center", justifyContent: "center" }}>
        <Txt weight="b" size={size * 0.4}>GP</Txt>
      </View>
    </View>
  );
}
