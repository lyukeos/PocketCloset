import React from 'react';
import { Circle, Defs, Ellipse, G, Line, Path, Pattern, Rect } from 'react-native-svg';
import { shade } from './color';
import type { Garment, Shape } from './types';

/**
 * Every garment is a vector template (shape) tinted with the colour + pattern
 * extracted from the user's photo. All shapes share the avatar's 200x320 canvas,
 * so the same art is used for the avatar layer and the closet thumbnail.
 */

const HEMS: Partial<Record<Shape, [number, number, number]>> = {
  blouse: [76, 124, 224],
  cardigan: [76, 124, 226],
  skirt: [62, 138, 257],
  aline: [58, 142, 264],
  slip: [64, 136, 264],
};

export const THUMB_VIEWBOX: Record<Shape, string> = {
  blouse: '52 138 96 92',
  cardigan: '52 138 96 92',
  skirt: '52 208 96 60',
  pants: '60 212 80 80',
  aline: '48 140 104 132',
  slip: '48 140 104 132',
  maryjane: '72 270 56 32',
  boot: '72 258 56 42',
  bow: '108 26 64 52',
  beret: '34 18 124 46',
};

function PatternDef({ id, g }: { id: string; g: Garment }) {
  const base = g.color;
  const accent = shade(base, base > '#888888' ? -0.12 : 0.18);
  const white = '#FFFFFF';
  switch (g.pattern) {
    case 'stripes':
      return (
        <Pattern id={id} patternUnits="userSpaceOnUse" width={8} height={8}>
          <Rect width={8} height={8} fill={base} />
          <Rect width={3} height={8} fill={white} opacity={0.8} />
        </Pattern>
      );
    case 'gingham':
      return (
        <Pattern id={id} patternUnits="userSpaceOnUse" width={10} height={10}>
          <Rect width={10} height={10} fill={white} />
          <Rect width={5} height={10} fill={base} opacity={0.55} />
          <Rect width={10} height={5} fill={base} opacity={0.55} />
        </Pattern>
      );
    case 'polka':
      return (
        <Pattern id={id} patternUnits="userSpaceOnUse" width={10} height={10}>
          <Rect width={10} height={10} fill={base} />
          <Circle cx={5} cy={5} r={1.8} fill={white} />
        </Pattern>
      );
    default:
      return (
        <Pattern id={id} patternUnits="userSpaceOnUse" width={10} height={10}>
          <Rect width={10} height={10} fill={base} />
          <Circle cx={2} cy={2} r={0.6} fill={accent} opacity={0.5} />
        </Pattern>
      );
  }
}

function Scallops({ x1, x2, y }: { x1: number; x2: number; y: number }) {
  const n = Math.max(4, Math.round((x2 - x1) / 7));
  const step = (x2 - x1) / n;
  return (
    <G>
      {Array.from({ length: n + 1 }, (_, i) => (
        <Circle key={i} cx={x1 + i * step} cy={y} r={step / 1.7} fill="#FFFFFF" stroke="#F1D6DD" strokeWidth={0.8} />
      ))}
    </G>
  );
}

export function GarmentArt({ g, uid }: { g: Garment; uid: string }) {
  const pid = `pat-${uid}`;
  const fill = `url(#${pid})`;
  const stroke = shade(g.color, -0.28);
  const sp = { fill, stroke, strokeWidth: 2, strokeLinejoin: 'round' as const };
  const hem = HEMS[g.shape];
  let body: React.ReactNode = null;

  switch (g.shape) {
    case 'blouse':
      body = (
        <G>
          <Path {...sp} d="M70 156 Q100 146 130 156 L140 184 L127 190 L124 224 L76 224 L73 190 L60 184 Z" />
          <Circle cx={91} cy={157} r={9} fill="#FFFFFF" stroke="#EBC9D2" strokeWidth={1.5} />
          <Circle cx={109} cy={157} r={9} fill="#FFFFFF" stroke="#EBC9D2" strokeWidth={1.5} />
          <Path d="M96 166 L100 170 L104 166 L100 162 Z" fill="#E8A3B4" />
        </G>
      );
      break;
    case 'cardigan':
      body = (
        <G>
          <Path {...sp} d="M70 156 Q100 146 130 156 L141 212 L128 215 L124 226 L76 226 L72 215 L59 212 Z" />
          <Line x1={100} y1={152} x2={100} y2={226} stroke={stroke} strokeWidth={1.5} />
          {[168, 184, 200, 216].map((y) => (
            <Circle key={y} cx={104} cy={y} r={2.2} fill="#FFF8F1" stroke={stroke} strokeWidth={0.8} />
          ))}
        </G>
      );
      break;
    case 'skirt':
      body = <Path {...sp} d="M76 218 L124 218 L138 256 Q100 264 62 256 Z" />;
      break;
    case 'pants':
      body = <Path {...sp} d="M76 218 L124 218 L123 290 L103 290 L100 238 L97 290 L77 290 Z" />;
      break;
    case 'aline':
      body = (
        <G>
          <Path {...sp} d="M74 154 Q100 146 126 154 L126 212 L142 262 Q100 272 58 262 L74 212 Z" />
          <Circle {...sp} cx={70} cy={163} r={11} />
          <Circle {...sp} cx={130} cy={163} r={11} />
          <Path d="M90 212 Q100 206 110 212 Q100 218 90 212 Z" fill="#FFFFFF" opacity={0.85} />
        </G>
      );
      break;
    case 'slip':
      body = (
        <G>
          <Line x1={84} y1={146} x2={84} y2={162} stroke={stroke} strokeWidth={2} />
          <Line x1={116} y1={146} x2={116} y2={162} stroke={stroke} strokeWidth={2} />
          <Path {...sp} d="M78 162 Q100 156 122 162 L124 212 L136 262 Q100 270 64 262 L76 212 Z" />
        </G>
      );
      break;
    case 'maryjane':
      body = (
        <G>
          <Ellipse {...sp} cx={90} cy={290} rx={12} ry={7} />
          <Ellipse {...sp} cx={110} cy={290} rx={12} ry={7} />
          <Line x1={84} y1={285} x2={96} y2={285} stroke={stroke} strokeWidth={2} />
          <Line x1={104} y1={285} x2={116} y2={285} stroke={stroke} strokeWidth={2} />
        </G>
      );
      break;
    case 'boot':
      body = (
        <G>
          <Rect {...sp} x={81} y={262} width={18} height={32} rx={6} />
          <Rect {...sp} x={101} y={262} width={18} height={32} rx={6} />
        </G>
      );
      break;
    case 'bow':
      body = (
        <G transform="translate(76 4)">
          <Path {...sp} d="M64 48 Q44 28 40 48 Q44 66 64 48 Z" />
          <Path {...sp} d="M64 48 Q84 28 88 48 Q84 66 64 48 Z" />
          <Path {...sp} d="M61 52 L52 72 L58 69 Z" />
          <Path {...sp} d="M67 52 L76 72 L70 69 Z" />
          <Circle {...sp} cx={64} cy={48} r={5} />
        </G>
      );
      break;
    case 'beret':
      body = (
        <G>
          <Ellipse {...sp} cx={96} cy={42} rx={58} ry={17} transform="rotate(-8 96 42)" />
          <Rect x={92} y={20} width={6} height={9} rx={3} fill={stroke} />
        </G>
      );
      break;
  }

  return (
    <G>
      <Defs>
        <PatternDef id={pid} g={g} />
      </Defs>
      {body}
      {g.pattern === 'lace' && hem && <Scallops x1={hem[0]} x2={hem[1]} y={hem[2]} />}
    </G>
  );
}
