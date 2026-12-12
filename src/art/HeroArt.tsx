import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";

/** Original illustration for the Home hero: warm sun, rolling hills, school with the emblem's flame. */
export function HeroArt({ width = 340, height = 170 }: { width?: number; height?: number }) {
  return (
    <Svg width={width} height={height} viewBox="-40 -24 420 200" preserveAspectRatio="xMaxYMax meet">
      <Defs>
        <LinearGradient id="sun" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFF3D0" />
          <Stop offset="1" stopColor="#F6D488" />
        </LinearGradient>
        {/* hills fade in from the left so the art blends into any banner colour (no hard box edge) */}
        <LinearGradient id="hill1" gradientUnits="userSpaceOnUse" x1="-40" y1="0" x2="70" y2="0">
          <Stop offset="0" stopColor="#E3A233" stopOpacity="0" />
          <Stop offset="1" stopColor="#DFA13A" stopOpacity="1" />
        </LinearGradient>
        <LinearGradient id="hill0" gradientUnits="userSpaceOnUse" x1="-40" y1="0" x2="80" y2="0">
          <Stop offset="0" stopColor="#F1C56E" stopOpacity="0" />
          <Stop offset="1" stopColor="#F1C56E" stopOpacity="0.75" />
        </LinearGradient>
      </Defs>
      <Circle cx="248" cy="62" r="52" fill="url(#sun)" opacity={0.9} />
      <Circle cx="248" cy="62" r="74" fill="#FFF3D0" opacity={0.25} />
      {/* back hills */}
      <Path d="M-40 130 C60 96 120 110 180 124 C240 138 300 100 380 112 L380 200 L-40 200 Z" fill="url(#hill0)" />
      <Path d="M-40 148 C70 124 140 140 210 146 C270 152 310 132 380 138 L380 200 L-40 200 Z" fill="url(#hill1)" />
      {/* school */}
      <G transform="translate(196 76)">
        <Rect x="0" y="40" width="96" height="40" rx="3" fill="#FFF8EA" />
        <Rect x="30" y="26" width="36" height="54" rx="3" fill="#FFFDF6" />
        <Path d="M24 28 L48 8 L72 28 Z" fill="#B7791A" />
        <Rect x="44" y="0" width="8" height="12" rx="2" fill="#B7791A" />
        <Path d="M48 -18 C55 -10 54 -3 48 2 C42 -3 41 -10 48 -18 Z" fill="#8F5E0C" />
        <Rect x="42" y="52" width="12" height="28" rx="6" fill="#C98A1B" />
        {[8, 18, 68, 78].map((x) => (
          <Rect key={x} x={x} y="50" width="8" height="12" rx="2" fill="#F1C56E" />
        ))}
        {[38, 56].map((x) => (
          <Rect key={x} x={x - 2} y="34" width="6" height="8" rx="1.5" fill="#F1C56E" />
        ))}
      </G>
      {/* trees */}
      <G>
        <Rect x="170" y="130" width="4" height="18" fill="#8F5E0C" />
        <Circle cx="172" cy="124" r="13" fill="#7FA66F" />
        <Rect x="314" y="126" width="4" height="20" fill="#8F5E0C" />
        <Circle cx="316" cy="118" r="15" fill="#6E9A5F" />
      </G>
      {/* birds */}
      <Path d="M150 38 q6 -7 12 0 q6 -7 12 0" stroke="#C98A1B" strokeWidth="2" fill="none" strokeLinecap="round" opacity={0.7} />
      <Path d="M186 22 q4 -5 8 0 q4 -5 8 0" stroke="#C98A1B" strokeWidth="2" fill="none" strokeLinecap="round" opacity={0.6} />
    </Svg>
  );
}

/** Soft decorative leaf pattern used behind headers/empty states. */
export function LeafMark({ size = 120, color = "#F1C56E", opacity = 0.35 }: { size?: number; color?: string; opacity?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" opacity={opacity}>
      <Path d="M60 6 C94 30 98 70 60 114 C22 70 26 30 60 6 Z" fill={color} />
      <Path d="M60 22 L60 104" stroke="#FFFFFF" strokeWidth="2" opacity={0.7} />
    </Svg>
  );
}
