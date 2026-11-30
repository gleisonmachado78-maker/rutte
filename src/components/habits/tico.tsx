import type { TicoMood } from '@/lib/habits';
import { cn } from '@/lib/utils';

const SKIN = '#F4C7A1';
const SKIN_DARK = '#E2A97F';
const HAIR = '#5B3A29';
const SHIRT = '#E24B4A';
const SHIRT_DARK = '#A32D2D';
const INK = '#2C2C2A';

/**
 * Tico, o sobrinho da Rutte: um menino de óculos redondos iguais aos da tia, de camiseta vermelha.
 * Cresce com a sequência (`stage` 0 = bebê … 6 = Super Tico) e muda de humor.
 * `anim`: 'hop' (pulinho) ou 'dance' (comemoração) por cima da respiração de sempre.
 */
export function Tico({ stage, mood, anim, size = 200, className, onClick, label = 'Tico, o sobrinho da Rutte' }: { stage: number; mood: TicoMood; anim?: 'hop' | 'dance' | null; size?: number; className?: string; onClick?: () => void; label?: string }) {
  const happy = mood === 'happy' || mood === 'done';
  const sad = mood === 'sad';
  const sleep = mood === 'sleep';
  const baby = stage === 0;
  const scale = baby ? 0.78 : stage === 1 ? 0.88 : 1;
  const ey = 88;

  return (
    <svg viewBox="0 0 200 200" width={size} height={size} role="img" aria-label={label} onClick={onClick} className={cn('overflow-visible', onClick && 'cursor-pointer', happy && 'tico-wave', className)}>
      <ellipse cx="100" cy="190" rx="42" ry="6" className="fill-foreground/10" />

      <g transform={`translate(100 188) scale(${scale}) translate(-100 -188)`}>
        <g className={cn('tico-body', anim === 'hop' && 'tico-hop', anim === 'dance' && 'tico-dance')}>
          {/* capa do Super Tico */}
          {stage >= 6 && <path d="M74 118 Q54 160 62 186 L138 186 Q146 160 126 118 Z" fill="#534AB7" />}
          {/* mochila (aparece dos lados) */}
          {stage >= 2 && stage < 6 && <rect x="66" y="118" width="68" height="38" rx="10" fill="#EF9F27" />}

          {/* pernas e tênis */}
          <rect x="85" y="158" width="10" height="22" rx="4" fill={SKIN} />
          <rect x="105" y="158" width="10" height="22" rx="4" fill={SKIN} />
          <path d="M80 186 q0 -8 10 -8 h4 q4 0 4 8 Z" fill="#fff" stroke={SHIRT_DARK} strokeWidth="2" />
          <path d="M102 186 q0 -8 4 -8 h4 q10 0 10 8 Z" fill="#fff" stroke={SHIRT_DARK} strokeWidth="2" />
          {/* bermuda */}
          <path d="M78 148 h44 l-2 16 h-17 l-3 -6 l-3 6 h-17 Z" fill={baby ? '#85B7EB' : '#185FA5'} />

          {/* braço esquerdo (parado) */}
          <g className="tico-arm-l">
            <path d={`M78 124 Q68 ${sad ? 146 : 140} ${sad ? 70 : 66} ${sad ? 154 : 150}`} stroke={SKIN} strokeWidth="9" fill="none" strokeLinecap="round" />
          </g>
          {/* braço direito (acena quando está feliz) */}
          <g className="tico-arm-r">
            <path d={`M122 124 Q132 ${sad ? 146 : 140} ${sad ? 130 : 134} ${sad ? 154 : 150}`} stroke={SKIN} strokeWidth="9" fill="none" strokeLinecap="round" />
          </g>

          {/* camiseta */}
          <rect x="72" y="114" width="56" height="40" rx="14" fill={baby ? '#F7C1C1' : SHIRT} />
          <path d="M72 124 l-6 8 l8 6 M128 124 l6 8 l-8 6" fill={baby ? '#F7C1C1' : SHIRT} />
          {stage >= 6 ? (
            <text x="100" y="142" textAnchor="middle" fontSize="18" fontWeight="800" fill="#EF9F27">
              T
            </text>
          ) : (
            !baby && <path d="M100 140 q-7 -7 -7 -11 q0 -5 7 -2 q7 -3 7 2 q0 4 -7 11 Z" fill="#FCEBEB" opacity=".9" />
          )}
          {/* alças da mochila */}
          {stage >= 2 && stage < 6 && <path d="M82 116 v36 M118 116 v36" stroke="#BA7517" strokeWidth="4" strokeLinecap="round" />}
          {/* medalha de ouro */}
          {stage >= 5 && stage < 6 && (
            <g>
              <path d="M92 116 l8 16 l8 -16" stroke="#378ADD" strokeWidth="4" fill="none" />
              <circle cx="100" cy="136" r="7" fill="#EF9F27" stroke="#BA7517" strokeWidth="2" />
            </g>
          )}

          {/* cabeça */}
          <circle cx="66" cy={ey + 2} r="6" fill={SKIN_DARK} />
          <circle cx="134" cy={ey + 2} r="6" fill={SKIN_DARK} />
          <circle cx="100" cy={ey} r="33" fill={SKIN} />
          {/* cabelo (bebê: só um cachinho) */}
          {baby ? (
            <path d="M98 56 q6 -8 10 -2 q-6 0 -6 6" stroke={HAIR} strokeWidth="3" fill="none" strokeLinecap="round" />
          ) : (
            <path d="M68 84 Q66 52 100 52 Q134 52 132 84 Q124 70 112 72 Q104 64 96 70 Q84 66 76 76 Q70 78 68 84 Z" fill={HAIR} />
          )}
          {!baby && stage < 4 && <path d="M98 54 q-4 -12 6 -14 q-4 6 2 10" fill={HAIR} />}
          {/* boné vermelho com a aba virada */}
          {stage === 4 && (
            <g>
              <path d="M66 76 Q68 46 100 46 Q132 46 134 76 Z" fill={SHIRT_DARK} />
              <path d="M126 74 q20 -2 24 6 q-12 2 -26 0 Z" fill={SHIRT_DARK} />
              <circle cx="100" cy="50" r="3" fill="#F09595" />
            </g>
          )}

          {/* cachecol que a tia tricotou */}
          {stage >= 3 && (
            <g>
              <rect x="76" y="114" width="48" height="10" rx="5" fill="#378ADD" />
              <path d="M84 116 v6 M94 116 v6 M106 116 v6 M116 116 v6" stroke="#185FA5" strokeWidth="2" />
              <rect x="110" y="118" width="10" height="22" rx="3" fill="#185FA5" transform="rotate(-10 115 129)" />
            </g>
          )}
          {/* olhos */}
          {sleep ? (
            <path d={`M82 ${ey} q6 5 12 0 M106 ${ey} q6 5 12 0`} stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          ) : happy ? (
            <path d={`M82 ${ey + 1} q6 -8 12 0 M106 ${ey + 1} q6 -8 12 0`} stroke={INK} strokeWidth="2.8" fill="none" strokeLinecap="round" />
          ) : (
            <g className="tico-blink">
              <circle cx={sad ? 87 : 89} cy={ey + (sad ? 2 : 0)} r="3.8" fill={INK} />
              <circle cx={sad ? 111 : 113} cy={ey + (sad ? 2 : 0)} r="3.8" fill={INK} />
              <circle cx="90.3" cy={ey - 1.3} r="1.2" fill="#fff" />
              <circle cx="114.3" cy={ey - 1.3} r="1.2" fill="#fff" />
            </g>
          )}
          {/* óculos redondos, iguais aos da tia Rutte */}
          <g stroke={INK} strokeWidth="2.4" fill="none">
            <circle cx="88" cy={ey} r="10.5" />
            <circle cx="112" cy={ey} r="10.5" />
            <path d={`M98.5 ${ey - 1} h3 M77.5 ${ey - 2} l-9 -3 M122.5 ${ey - 2} l9 -3`} />
          </g>
          {/* sobrancelhas */}
          {mood === 'worried' && <path d={`M80 ${ey - 15} l11 3 M120 ${ey - 15} l-11 3`} stroke={HAIR} strokeWidth="3" strokeLinecap="round" />}
          {sad && <path d={`M80 ${ey - 12} l11 -4 M120 ${ey - 12} l-11 -4`} stroke={HAIR} strokeWidth="3" strokeLinecap="round" />}
          {/* bochechas */}
          <circle cx="80" cy={ey + 13} r="5" fill="#F09595" opacity=".7" />
          <circle cx="120" cy={ey + 13} r="5" fill="#F09595" opacity=".7" />
          {/* boca */}
          {baby ? (
            <g>
              <circle cx="100" cy={ey + 18} r="6" fill="#85B7EB" />
              <circle cx="100" cy={ey + 18} r="3" fill="#fff" />
            </g>
          ) : happy ? (
            <path d={`M90 ${ey + 14} q10 12 20 0 Z`} fill={SHIRT_DARK} />
          ) : sad ? (
            <path d={`M92 ${ey + 20} q8 -7 16 0`} stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          ) : mood === 'worried' ? (
            <path d={`M94 ${ey + 17} h12`} stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          ) : (
            <path d={`M92 ${ey + 15} q8 6 16 0`} stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          )}
        </g>
      </g>

      {sleep && (
        <text x="140" y="52" className="tico-zzz fill-foreground/60" fontSize="16" fontWeight="700">
          z z
        </text>
      )}
      {mood === 'worried' && <path className="tico-sweat" d="M138 68 q6 10 0 14 q-6 -4 0 -14" fill="#85B7EB" />}
      {sad && (
        <g>
          <ellipse cx="100" cy="22" rx="30" ry="11" className="fill-foreground/25" />
          <ellipse cx="84" cy="18" rx="14" ry="9" className="fill-foreground/25" />
          <ellipse cx="116" cy="16" rx="16" ry="10" className="fill-foreground/25" />
          <path className="tico-rain" d="M88 37 v8 M100 39 v8 M112 37 v8" stroke="#378ADD" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {anim === 'dance' &&
        Array.from({ length: 8 }, (_, i) => {
          const a = (i * 45 * Math.PI) / 180;
          return <circle key={i} className="tico-spark" cx={100 + Math.cos(a) * 82} cy={110 + Math.sin(a) * 76} r="5" fill={i % 2 ? '#EF9F27' : '#E24B4A'} />;
        })}
    </svg>
  );
}
