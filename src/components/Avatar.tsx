import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { GarmentArt, THUMB_VIEWBOX } from './garmentArt';
import { shade } from '../color';
import type { AvatarLook, Garment, HairStyle } from '../types';

export const DEFAULT_LOOK: AvatarLook = { hair: 'long', hairColor: '#8B5E4A', skin: '#FDE3D3' };
export const HAIR_COLORS = ['#8B5E4A', '#3B2A26', '#E3C08D', '#C9683F', '#F2B8C6', '#B9A3E3'];
export const SKIN_TONES = ['#FDE3D3', '#F6D0B1', '#E2A97E', '#B97A52', '#7E4E32'];

function HairBack({ style, fill, line }: { style: HairStyle; fill: string; line: string }) {
  const p = { fill, stroke: line, strokeWidth: 2 };
  if (style === 'bob') return <Path {...p} d="M34 92 Q34 24 100 24 Q166 24 166 92 L166 138 Q150 148 140 136 L60 136 Q50 148 34 138 Z" />;
  if (style === 'pigtails')
    return (
      <G>
        <Ellipse {...p} cx={34} cy={136} rx={16} ry={36} transform="rotate(10 34 136)" />
        <Ellipse {...p} cx={166} cy={136} rx={16} ry={36} transform="rotate(-10 166 136)" />
        <Path {...p} d="M38 96 Q38 26 100 26 Q162 26 162 96 L160 118 L40 118 Z" />
      </G>
    );
  return <Path {...p} d="M34 92 Q34 24 100 24 Q166 24 166 92 L170 168 Q150 178 136 160 L64 160 Q50 178 30 168 Z" />;
}

function PigtailRibbons() {
  const bow = (x: number, flip: number) => (
    <G transform={`translate(${x} 100) scale(${flip} 1)`}>
      <Path d="M0 0 Q-12 -10 -14 0 Q-12 10 0 0 Z M0 0 Q12 -10 14 0 Q12 10 0 0 Z" fill="#F4A7B9" stroke="#C96F88" strokeWidth={1.2} />
      <Circle r={3} fill="#C96F88" />
    </G>
  );
  return <G>{bow(36, 1)}{bow(164, -1)}</G>;
}

type Props = { worn: Garment[]; size?: number; look?: AvatarLook };

/** Chibi avatar: big head, tiny body. Garment layers are drawn in a fixed order. */
export function Avatar({ worn, size = 260, look = DEFAULT_LOOK }: Props) {
  const SKIN = look.skin;
  const SKIN_LINE = shade(look.skin, -0.12);
  const HAIR = look.hairColor;
  const HAIR_LINE = shade(look.hairColor, -0.15);
  const by = (c: Garment['category']) => worn.find((g) => g.category === c);
  const dress = by('dress');
  const top = dress ? undefined : by('top');
  const bottom = dress ? undefined : by('bottom');
  const shoes = by('shoes');
  const acc = by('accessory');

  return (
    <Svg width={size} height={(size * 320) / 200} viewBox="0 0 200 320">
      <HairBack style={look.hair} fill={HAIR} line={HAIR_LINE} />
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

      {bottom && <GarmentArt g={bottom} uid={`av-${bottom.id}`} />}
      {top && <GarmentArt g={top} uid={`av-${top.id}`} />}
      {dress && <GarmentArt g={dress} uid={`av-${dress.id}`} />}
      {shoes && <GarmentArt g={shoes} uid={`av-${shoes.id}`} />}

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

      {look.hair === 'pigtails' && <PigtailRibbons />}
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
