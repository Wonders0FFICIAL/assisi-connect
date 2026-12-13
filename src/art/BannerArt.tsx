import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop, Text as SvgText } from "react-native-svg";

/** Original banner illustrations. All share a 200×150 box and sit at the banner's bottom-right. */
type P = { width?: number; height?: number };
const W = 200, H = 150;
const frame = (w?: number, h?: number) => ({ width: w ?? 170, height: h ?? 128, viewBox: `0 0 ${W} ${H}` });

export function CoinArt(p: P) {
  return (
    <Svg {...frame(p.width, p.height)}>
      <Defs>
        <LinearGradient id="coin" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFE08A" /><Stop offset="1" stopColor="#E3A22A" /></LinearGradient>
      </Defs>
      <Circle cx="120" cy="70" r="62" fill="#FFFFFF" opacity={0.08} />
      {/* coin stack */}
      {[0, 1, 2, 3].map((i) => (
        <G key={i}>
          <Rect x="22" y={112 - i * 14} width="62" height="12" rx="6" fill="#C98A1B" />
          <Ellipse cx="53" cy={112 - i * 14} rx="31" ry="9" fill="url(#coin)" />
        </G>
      ))}
      {/* big rupee coin */}
      <Circle cx="132" cy="74" r="46" fill="#B8780F" />
      <Circle cx="132" cy="70" r="46" fill="url(#coin)" />
      <Circle cx="132" cy="70" r="36" fill="none" stroke="#FFF3C9" strokeWidth="2.5" strokeDasharray="3 5" />
      <SvgText x="132" y="85" fontSize="46" fontWeight="800" fill="#8F5E0C" textAnchor="middle">₹</SvgText>
      <Path d="M170 22 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 z" fill="#FFF3C9" />
      <Path d="M92 24 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 z" fill="#FFF3C9" opacity={0.8} />
    </Svg>
  );
}

export function BookArt(p: P) {
  return (
    <Svg {...frame(p.width, p.height)}>
      <Circle cx="130" cy="64" r="58" fill="#FFFFFF" opacity={0.12} />
      {/* open book */}
      <Path d="M20 118 L100 104 L180 118 L180 132 L100 120 L20 132 Z" fill="#2E5E8F" opacity={0.35} />
      <Path d="M24 56 C54 48 80 52 100 64 L100 116 C80 104 54 100 24 108 Z" fill="#FFFDF6" />
      <Path d="M176 56 C146 48 120 52 100 64 L100 116 C120 104 146 100 176 108 Z" fill="#FBF3E2" />
      {[70, 80, 90].map((y, i) => (
        <G key={y}>
          <Path d={`M36 ${y - 12 + i * 2} C54 ${y - 16 + i * 2} 70 ${y - 12 + i * 2} 86 ${y - 4 + i * 2}`} stroke="#B9CFE6" strokeWidth="3" fill="none" strokeLinecap="round" />
          <Path d={`M114 ${y - 4 + i * 2} C130 ${y - 12 + i * 2} 146 ${y - 16 + i * 2} 164 ${y - 12 + i * 2}`} stroke="#E8D8B8" strokeWidth="3" fill="none" strokeLinecap="round" />
        </G>
      ))}
      <Rect x="96" y="60" width="8" height="58" fill="#7FA66F" opacity={0.6} />
      {/* pencil */}
      <G transform="translate(138 14) rotate(28)">
        <Rect x="0" y="0" width="14" height="62" rx="3" fill="#F4C763" />
        <Rect x="0" y="0" width="14" height="10" rx="3" fill="#E5857A" />
        <Path d="M0 62 L7 78 L14 62 Z" fill="#F3DDB5" />
        <Path d="M4.5 72 L7 78 L9.5 72 Z" fill="#3A2A1A" />
      </G>
      <Path d="M30 22 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 z" fill="#FFFFFF" opacity={0.85} />
      <Circle cx="68" cy="30" r="3" fill="#FFFFFF" opacity={0.7} />
    </Svg>
  );
}

export function PartyArt(p: P) {
  const bits: [number, number, number, string][] = [[24, 40, 20, "#FFD36B"], [60, 20, -30, "#FFFFFF"], [96, 46, 40, "#9FD3C7"], [140, 18, 15, "#FFD36B"], [172, 50, -25, "#FFFFFF"], [48, 78, 60, "#FFB3C1"], [150, 84, 10, "#9FD3C7"]];
  return (
    <Svg {...frame(p.width, p.height)}>
      <Circle cx="110" cy="84" r="56" fill="#FFFFFF" opacity={0.1} />
      {/* bunting */}
      <Path d="M0 18 Q100 52 200 14" stroke="#FFFFFF" strokeWidth="2" fill="none" opacity={0.7} />
      {[[24, 26, "#FFD36B"], [58, 35, "#FFFFFF"], [94, 40, "#9FD3C7"], [130, 38, "#FFB3C1"], [166, 30, "#FFD36B"]].map(([x, y, c], i) => (
        <Path key={i} d={`M${(x as number) - 10} ${y as number} L${(x as number) + 10} ${(y as number) - 2} L${x as number} ${(y as number) + 20} Z`} fill={c as string} />
      ))}
      {bits.map(([x, y, r, c], i) => <Rect key={i} x={x} y={y + 20} width="9" height="5" rx="1.5" fill={c} transform={`rotate(${r} ${x} ${y + 20})`} />)}
      {/* trophy */}
      <Path d="M82 70 H122 V92 C122 104 112 110 102 110 C92 110 82 104 82 92 Z" fill="#F4C763" />
      <Path d="M82 76 H70 C70 92 78 96 86 96 M122 76 H134 C134 92 126 96 118 96" stroke="#E3A233" strokeWidth="5" fill="none" strokeLinecap="round" />
      <Rect x="97" y="108" width="10" height="14" fill="#E3A233" />
      <Rect x="84" y="120" width="36" height="10" rx="4" fill="#C98A1B" />
      <Path d="M102 80 l4 8 9 1 -7 6 2 9 -8 -5 -8 5 2 -9 -7 -6 9 -1 z" fill="#FFF3C9" />
    </Svg>
  );
}

export function BalloonArt(p: P) {
  const balloon = (cx: number, cy: number, c: string, s = 1) => (
    <G key={cx}>
      <Path d={`M${cx} ${cy + 36 * s} C${cx - 4} ${cy + 70} ${cx + 6} ${cy + 88} ${cx} ${cy + 112}`} stroke="#FFFFFF" strokeWidth="1.5" opacity={0.7} fill="none" />
      <Ellipse cx={cx} cy={cy} rx={26 * s} ry={32 * s} fill={c} />
      <Path d={`M${cx - 4} ${cy + 32 * s} l4 6 4 -6 z`} fill={c} />
      <Ellipse cx={cx - 9 * s} cy={cy - 12 * s} rx={5 * s} ry={9 * s} fill="#FFFFFF" opacity={0.35} />
    </G>
  );
  return (
    <Svg {...frame(p.width, p.height)}>
      <Circle cx="110" cy="70" r="58" fill="#FFFFFF" opacity={0.12} />
      {balloon(60, 52, "#F0A04B", 0.9)}
      {balloon(106, 38, "#C65B72")}
      {balloon(152, 58, "#8A4F7D", 0.85)}
      {/* gift */}
      <Rect x="86" y="106" width="52" height="38" rx="6" fill="#FFF8EA" />
      <Rect x="108" y="106" width="8" height="38" fill="#E5857A" />
      <Rect x="86" y="120" width="52" height="7" fill="#E5857A" />
      <Path d="M112 106 C100 90 90 104 112 106 C134 104 124 90 112 106" fill="#E5857A" />
    </Svg>
  );
}

export function BusArt(p: P) {
  return (
    <Svg {...frame(p.width, p.height)}>
      <Circle cx="120" cy="62" r="54" fill="#FFFFFF" opacity={0.14} />
      {/* road */}
      <Rect x="0" y="124" width="200" height="26" fill="#2F4A33" opacity={0.35} />
      {[10, 50, 90, 130, 170].map((x) => <Rect key={x} x={x} y="135" width="24" height="3" rx="1.5" fill="#FFFFFF" opacity={0.7} />)}
      {/* bus */}
      <Rect x="20" y="58" width="150" height="62" rx="14" fill="#F4C763" />
      <Rect x="20" y="96" width="150" height="8" fill="#E3A233" />
      <Path d="M170 74 L186 74 Q192 74 192 82 L192 108 Q192 120 182 120 L170 120 Z" fill="#E8B04A" />
      {[34, 64, 94, 124].map((x) => <Rect key={x} x={x} y="68" width="22" height="22" rx="5" fill="#EAF6FB" />)}
      <Rect x="150" y="68" width="16" height="22" rx="5" fill="#CDE7F2" />
      <Rect x="176" y="82" width="12" height="12" rx="3" fill="#EAF6FB" />
      <Circle cx="56" cy="122" r="13" fill="#2B2019" /><Circle cx="56" cy="122" r="6" fill="#C9C2B8" />
      <Circle cx="146" cy="122" r="13" fill="#2B2019" /><Circle cx="146" cy="122" r="6" fill="#C9C2B8" />
      <Rect x="26" y="52" width="40" height="8" rx="3" fill="#8F5E0C" />
      <Path d="M170 30 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 z" fill="#FFFFFF" opacity={0.9} />
      <Circle cx="40" cy="30" r="3" fill="#FFFFFF" opacity={0.7} />
    </Svg>
  );
}

export function AlbumArt(p: P) {
  const frameAt = (x: number, y: number, r: number, c1: string, c2: string, k: string) => (
    <G key={k} transform={`translate(${x} ${y}) rotate(${r})`}>
      <Rect x="0" y="0" width="82" height="96" rx="8" fill="#FFFFFF" />
      <Rect x="7" y="7" width="68" height="64" rx="4" fill={c1} />
      <Circle cx="56" cy="24" r="8" fill="#FFF3C9" />
      <Path d="M7 71 L30 38 L46 58 L58 46 L75 71 Z" fill={c2} />
      <Rect x="14" y="80" width="40" height="5" rx="2.5" fill="#EDE2D1" />
    </G>
  );
  return (
    <Svg {...frame(p.width, p.height)}>
      <Circle cx="110" cy="70" r="56" fill="#FFFFFF" opacity={0.16} />
      {frameAt(24, 36, -12, "#9FD3C7", "#5E8A5A", "a")}
      {frameAt(96, 22, 9, "#F9D5DC", "#C65B72", "b")}
      {frameAt(60, 46, -2, "#F6D488", "#D9871A", "c")}
      <Path d="M168 108 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 z" fill="#FFFFFF" opacity={0.9} />
    </Svg>
  );
}

export function MedalArt(p: P) {
  return (
    <Svg {...frame(p.width, p.height)}>
      <Defs>
        <LinearGradient id="medal" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFE7A0" /><Stop offset="1" stopColor="#E3A233" /></LinearGradient>
      </Defs>
      <Circle cx="110" cy="74" r="58" fill="#FFFFFF" opacity={0.15} />
      <Path d="M78 8 L100 60 L120 54 L102 6 Z" fill="#E5857A" />
      <Path d="M142 8 L120 60 L100 54 L118 6 Z" fill="#C8573A" />
      <Circle cx="110" cy="92" r="42" fill="#B8780F" />
      <Circle cx="110" cy="88" r="42" fill="url(#medal)" />
      <Circle cx="110" cy="88" r="31" fill="none" stroke="#FFF6D6" strokeWidth="2.5" />
      <Path d="M110 62 l7 16 17 2 -13 11 4 17 -15 -9 -15 9 4 -17 -13 -11 17 -2 z" fill="#FFF6D6" />
      {/* laurel */}
      {[0, 1, 2, 3].map((i) => <Ellipse key={`l${i}`} cx={62 + i * 3} cy={104 - i * 14} rx="5" ry="9" fill="#FFFFFF" opacity={0.7} transform={`rotate(${-30 - i * 8} ${62 + i * 3} ${104 - i * 14})`} />)}
      {[0, 1, 2, 3].map((i) => <Ellipse key={`r${i}`} cx={158 - i * 3} cy={104 - i * 14} rx="5" ry="9" fill="#FFFFFF" opacity={0.7} transform={`rotate(${30 + i * 8} ${158 - i * 3} ${104 - i * 14})`} />)}
      <Path d="M30 30 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 z" fill="#FFFFFF" opacity={0.9} />
    </Svg>
  );
}

/** Soft concentric rings used as a banner texture. */
export function Rings({ size = 200, color = "#FFFFFF", opacity = 0.12 }: { size?: number; color?: string; opacity?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200" opacity={opacity}>
      {[90, 68, 46, 24].map((r) => <Circle key={r} cx="100" cy="100" r={r} fill="none" stroke={color} strokeWidth="2" />)}
    </Svg>
  );
}
