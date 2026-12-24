import { harmonyColors, type HarmonyType } from '../lib/harmonies';

const VIEWBOX_SIZE = 20;
const CENTER = 10;
const RING_RADIUS = 7;
const BASE_DOT_RADIUS = 2.2;
const HARMONY_DOT_RADIUS = 1.7;
const SHADE_RADII = [7, 3.5, 0] as const;
const SHADE_OPACITIES = [1, 0.65, 0.35] as const;
const RAD_PER_DEG = Math.PI / 180;
const REFERENCE_BASE = { angle: 0, saturation: 1, value: 1 } as const;

/** Tiny circle with dots at each harmony offset (or along one radius for shades), derived from harmonyColors. */
export function HarmonyIcon({ type }: { type: HarmonyType }) {
  const offsets = harmonyColors(REFERENCE_BASE, type)
    .map((color) => color.offset)
    .filter((offset): offset is number => offset !== undefined);

  return (
    <svg
      viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}
      className="size-4 shrink-0"
      aria-hidden="true"
      focusable="false"
    >
      <circle
        cx={CENTER}
        cy={CENTER}
        r={RING_RADIUS}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        opacity="0.45"
      />
      {type === 'shades'
        ? SHADE_RADII.map((radius, index) => (
          <circle
            key={radius}
            cx={CENTER}
            cy={CENTER - radius}
            r={index === 0 ? BASE_DOT_RADIUS : HARMONY_DOT_RADIUS}
            fill="currentColor"
            opacity={SHADE_OPACITIES[index]}
          />
        ))
        : offsets.map((offset) => {
          const radians = offset * RAD_PER_DEG;
          const cx = CENTER + Math.sin(radians) * RING_RADIUS;
          const cy = CENTER - Math.cos(radians) * RING_RADIUS;
          return (
            <circle
              key={offset}
              cx={cx}
              cy={cy}
              r={offset === 0 ? BASE_DOT_RADIUS : HARMONY_DOT_RADIUS}
              fill="currentColor"
            />
          );
        })}
    </svg>
  );
}
