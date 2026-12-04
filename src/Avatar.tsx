import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { GarmentArt, THUMB_VIEWBOX } from './garmentArt';
import type { Garment } from './types';

const SKIN = '#FDE3D3';
const SKIN_LINE = '#E9BFAE';
const HAIR = '#8B5E4A';
const HAIR_LINE = '#6E4636';

type Props = { worn: Garment[]; size?: number };

/** Chibi avatar: big head, tiny body. Garment layers are drawn in a fixed order. */
export function Avatar({ worn, size = 260 }: Props) {
  const by = (c: Garment['category']) => worn.find((g) => g.category === c);
  const dress = by('dress');
  const top = dress ? undefined : by('top');
  const bottom = dress ? undefined : by('bottom');
  const shoes = by('shoes');
  const acc = by('accessory');

  return (
    <Svg width={size} height={(size * 320) / 200} viewBox="0 0 200 320">
      {/* hair (back) */}
      <Path d="M34 92 Q34 24 100 24 Q166 24 166 92 L170 168 Q150 178 136 160 L64 160 Q50 178 30 168 Z" fill={HAIR} stroke={HAIR_LINE} strokeWidth={2} />
      {/* legs + feet */}
      <Rect x={84} y={218} width={13} height={70} rx={6} fill={SKIN} stroke={SKIN_LINE} strokeWidth={1.5} />
      <Rect x={103} y={218} width={13} height={70} rx={6} fill={SKIN} stroke={SKIN_LINE} strokeWidth={1.5} />
      <Ellipse cx={90} cy={290} rx={9} ry={5} fill={SKIN} stroke={SKIN_LINE} strokeWidth={1.5} />
      <Ellipse cx={110} cy={290} rx={9} ry={5} fill={SKIN} stroke={SKIN_LINE} strokeWidth={1.5} />
      {/* arms */}
      <Rect x={60} y={158} width={14} height={56} rx={7} fill={SKIN} stroke={SKIN_LINE} strokeWidth={1.5} />
      <Rect x={126} y={158} width={14} height={56} rx={7} fill={SKIN} stroke={SKIN_LINE} strokeWidth={1.5} />
      <Circle cx={67} cy={216} r={7} fill={SKIN} stroke={SKIN_LINE} strokeWidth={1.5} />
      <Circle cx={133} cy={216} r={7} fill={SKIN} stroke={SKIN_LINE} strokeWidth={1.5} />
      {/* base layer: cream camisole + bloomers so the avatar is never bare */}
      <Path d="M78 156 Q100 150 122 156 L124 222 L76 222 Z" fill="#FFF8F1" stroke="#EAD9CF" strokeWidth={1.5} />
      <Path d="M77 218 L123 218 L123 236 Q100 242 77 236 Z" fill="#FFF8F1" stroke="#EAD9CF" strokeWidth={1.5} />

      {shoes && <GarmentArt g={shoes} uid={`av-${shoes.id}`} />}
      {bottom && <GarmentArt g={bottom} uid={`av-${bottom.id}`} />}
      {top && <GarmentArt g={top} uid={`av-${top.id}`} />}
      {dress && <GarmentArt g={dress} uid={`av-${dress.id}`} />}

      {/* neck + head */}
      <Rect x={93} y={140} width={14} height={16} rx={5} fill={SKIN} />
      <Circle cx={100} cy={96} r={60} fill={SKIN} stroke={SKIN_LINE} strokeWidth={2} />
      {/* face */}
      <Ellipse cx={80} cy={110} rx={8} ry={11} fill="#3B2630" />
      <Ellipse cx={120} cy={110} rx={8} ry={11} fill="#3B2630" />
      <Circle cx={83} cy={105} r={3} fill="#FFFFFF" />
      <Circle cx={123} cy={105} r={3} fill="#FFFFFF" />
      <Path d="M70 101 L66 97 M72 99 L70 94" stroke="#3B2630" strokeWidth={1.6} strokeLinecap="round" />
      <Path d="M130 101 L134 97 M128 99 L130 94" stroke="#3B2630" strokeWidth={1.6} strokeLinecap="round" />
      <Ellipse cx={68} cy={127} rx={9} ry={5} fill="#F4A7B9" opacity={0.7} />
      <Ellipse cx={132} cy={127} rx={9} ry={5} fill="#F4A7B9" opacity={0.7} />
      <Path d="M95 129 Q100 134 105 129" stroke="#B65C73" strokeWidth={2} fill="none" strokeLinecap="round" />
      {/* bangs */}
      <Path d="M40 96 Q42 36 100 36 Q158 36 160 96 Q142 70 122 64 Q112 80 100 68 Q88 80 78 64 Q58 70 40 96 Z" fill={HAIR} stroke={HAIR_LINE} strokeWidth={2} />

      {acc && <GarmentArt g={acc} uid={`av-${acc.id}`} />}
    </Svg>
  );
}

/** Closet thumbnail: the same vector art, cropped to the garment. */
export function GarmentThumb({ g, size = 72 }: { g: Garment; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox={THUMB_VIEWBOX[g.shape]} preserveAspectRatio="xMidYMid meet">
      <G>
        <GarmentArt g={g} uid={`th-${g.id}`} />
      </G>
    </Svg>
  );
}
