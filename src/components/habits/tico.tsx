import type { TicoMood } from '@/lib/habits';
import { cn } from '@/lib/utils';

/**
 * Tico, o neto da Rutte: um passarinho vermelho de óculos redondos (iguais aos da vó).
 * Evolui com a sequência (`stage` 0 = ovo … 6 = Super Tico) e muda de humor.
 * `anim`: 'hop' (pulinho) ou 'dance' (comemoração) por cima da respiração de sempre.
 */
export function Tico({ stage, mood, anim, size = 200, className, onClick, label = 'Tico, o neto da Rutte' }: { stage: number; mood: TicoMood; anim?: 'hop' | 'dance' | null; size?: number; className?: string; onClick?: () => void; label?: string }) {
  const happy = mood === 'happy' || mood === 'done';
  const sad = mood === 'sad';
  const sleep = mood === 'sleep';
  const ey = 114;
  const scale = stage === 1 ? 0.84 : 1;

  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      role="img"
      aria-label={label}
      onClick={onClick}
      className={cn('overflow-visible', onClick && 'cursor-pointer', happy && 'tico-flap', className)}
    >
      <ellipse cx="100" cy="190" rx="46" ry="6" className="fill-foreground/10" />

      {stage === 0 ? (
        <g className={cn('tico-body', anim === 'hop' && 'tico-hop', anim === 'dance' && 'tico-dance')}>
          <ellipse cx="100" cy="130" rx="42" ry="54" fill="#FFF4F4" stroke="#F09595" strokeWidth="3" />
          <path d="M66 122 l11 9 l11 -9 l11 9 l11 -9 l11 9 l11 -9" stroke="#E24B4A" strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle cx="86" cy="146" r="4.5" fill="#E24B4A" />
          <circle cx="114" cy="156" r="5.5" fill="#E24B4A" />
          <circle cx="102" cy="98" r="3.5" fill="#E24B4A" />
          {/* os óculos da vó já esperando o neto */}
          <g transform="translate(0 -6)" stroke="#2C2C2A" strokeWidth="2.5" fill="none" opacity=".85">
            <circle cx="88" cy="112" r="8" />
            <circle cx="112" cy="112" r="8" />
            <path d="M96 112 h8" />
          </g>
        </g>
      ) : (
        <g transform={`translate(100 175) scale(${scale}) translate(-100 -175)`}>
          <g className={cn('tico-body', anim === 'hop' && 'tico-hop', anim === 'dance' && 'tico-dance')}>
            {/* capa do Super Tico */}
            {stage >= 6 && <path d="M68 96 Q46 150 58 180 L142 180 Q154 150 132 96 Z" fill="#534AB7" />}
            {/* pezinhos */}
            <path d="M88 176 v8 M83 184 h11 M112 176 v8 M107 184 h11" stroke="#EF9F27" strokeWidth="4" strokeLinecap="round" />
            {/* asas */}
            <g className="tico-wing-l">
              <ellipse cx="60" cy="130" rx="14" ry="24" fill="#A32D2D" transform={`rotate(${sad ? 28 : 15} 60 130)`} />
            </g>
            <g className="tico-wing-r">
              <ellipse cx="140" cy="130" rx="14" ry="24" fill="#A32D2D" transform={`rotate(${sad ? -28 : -15} 140 130)`} />
            </g>
            {/* corpo e barriga */}
            <ellipse cx="100" cy="130" rx="44" ry="50" fill="#E24B4A" />
            <ellipse cx="100" cy="148" rx="28" ry="28" fill="#FFF4F4" />
            {/* topete */}
            {stage >= 2 && <path d="M92 82 q2 -18 10 -20 q-2 10 4 16 q4 -10 12 -10 q-6 8 -4 16 Z" fill="#A32D2D" />}
            {/* boné (vermelho Rutte, aba virada) */}
            {stage === 4 && (
              <g>
                <path d="M68 92 Q100 58 132 92 Z" fill="#791F1F" />
                <path d="M126 90 q22 -2 26 6 q-14 2 -28 0 Z" fill="#791F1F" />
                <circle cx="100" cy="72" r="3" fill="#F09595" />
              </g>
            )}
            {/* coroa */}
            {stage >= 5 && <path d="M76 86 l6 -20 l11 13 l7 -18 l7 18 l11 -13 l6 20 Z" fill="#EF9F27" stroke="#BA7517" strokeWidth="2" strokeLinejoin="round" />}

            {/* olhos */}
            {sleep ? (
              <path d={`M80 ${ey} q8 6 16 0 M104 ${ey} q8 6 16 0`} stroke="#2C2C2A" strokeWidth="3" fill="none" strokeLinecap="round" />
            ) : happy ? (
              <path d={`M80 ${ey + 2} q8 -10 16 0 M104 ${ey + 2} q8 -10 16 0`} stroke="#2C2C2A" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            ) : (
              <g className="tico-blink">
                <circle cx="88" cy={ey} r="8.5" fill="#fff" />
                <circle cx="112" cy={ey} r="8.5" fill="#fff" />
                <circle cx={sad ? 87 : 90} cy={ey + (sad ? 3 : 1)} r="4.6" fill="#2C2C2A" />
                <circle cx={sad ? 111 : 114} cy={ey + (sad ? 3 : 1)} r="4.6" fill="#2C2C2A" />
                <circle cx="91.5" cy={ey - 2} r="1.6" fill="#fff" />
                <circle cx="115.5" cy={ey - 2} r="1.6" fill="#fff" />
              </g>
            )}
            {/* óculos redondos, iguais aos da vó Rutte */}
            <g stroke="#2C2C2A" strokeWidth="2.6" fill="none">
              <circle cx="88" cy={ey} r="12" />
              <circle cx="112" cy={ey} r="12" />
              <path d={`M100 ${ey - 1} h0.1`} strokeWidth="5" strokeLinecap="round" />
              <path d={`M76 ${ey - 2} l-8 -3 M124 ${ey - 2} l8 -3`} />
            </g>
            {/* sobrancelhas */}
            {mood === 'worried' && <path d={`M78 ${ey - 17} l12 4 M122 ${ey - 17} l-12 4`} stroke="#2C2C2A" strokeWidth="3" strokeLinecap="round" />}
            {sad && <path d={`M78 ${ey - 13} l12 -4 M122 ${ey - 13} l-12 -4`} stroke="#2C2C2A" strokeWidth="3" strokeLinecap="round" />}

            {/* bico */}
            <path d={`M92 128 L100 ${happy ? 144 : 138} L108 128 Z`} fill="#EF9F27" />
            {happy && <path d="M93.5 130 L100 141 L106.5 130 Z" fill="#BA7517" />}
            {/* bochechas */}
            <circle cx="72" cy="130" r="6" fill="#F09595" opacity=".8" />
            <circle cx="128" cy="130" r="6" fill="#F09595" opacity=".8" />
            {/* cachecol que a vó tricotou */}
            {stage >= 3 && (
              <g>
                <path d="M62 152 Q100 170 138 152 L136 163 Q100 180 64 163 Z" fill="#378ADD" />
                <path d="M74 158 l2 9 M88 162 l1 9 M112 162 l-1 9 M126 158 l-2 9" stroke="#185FA5" strokeWidth="2" />
                <rect x="116" y="160" width="11" height="24" rx="3" fill="#185FA5" transform="rotate(-12 121 172)" />
              </g>
            )}
          </g>
        </g>
      )}

      {sleep && (
        <text x="140" y="74" className="tico-zzz fill-foreground/60" fontSize="16" fontWeight="700">
          z z
        </text>
      )}
      {mood === 'worried' && <path className="tico-sweat" d="M142 96 q6 10 0 14 q-6 -4 0 -14" fill="#85B7EB" />}
      {sad && (
        <g>
          <ellipse cx="100" cy="34" rx="30" ry="12" className="fill-foreground/25" />
          <ellipse cx="84" cy="30" rx="14" ry="10" className="fill-foreground/25" />
          <ellipse cx="116" cy="28" rx="16" ry="11" className="fill-foreground/25" />
          <path className="tico-rain" d="M88 50 v8 M100 52 v8 M112 50 v8" stroke="#378ADD" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {anim === 'dance' &&
        Array.from({ length: 8 }, (_, i) => {
          const a = (i * 45 * Math.PI) / 180;
          return <circle key={i} className="tico-spark" cx={100 + Math.cos(a) * 82} cy={120 + Math.sin(a) * 72} r="5" fill={i % 2 ? '#EF9F27' : '#E24B4A'} />;
        })}
    </svg>
  );
}
