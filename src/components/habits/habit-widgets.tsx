import { addMonths, eachDayOfInterval, endOfMonth, format, getDay, isSameMonth, startOfMonth, subMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Award, ChevronLeft, ChevronRight, Flame, Lock, ShieldCheck, Star } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Tico } from '@/components/habits/tico';
import { Progress } from '@/components/ui/form-controls';
import { useHabits } from '@/hooks/use-data';
import { type Badge, dayStatus, dueOn, iso, nextTicoStage, overallStreak, ticoMood, type TicoMood, ticoPhrase, ticoStage } from '@/lib/habits';
import { cn } from '@/lib/utils';
import type { Habit } from '@/types';

/* ----------------------------------- Tico em destaque ----------------------------------- */

export function TicoHero({
  streak,
  mood,
  anim,
  name,
  seed,
  doneCount,
  dueCount,
  protectionUsed,
  onPoke,
}: {
  streak: number;
  mood: TicoMood;
  anim: 'hop' | 'dance' | null;
  name: string;
  seed: number;
  doneCount: number;
  dueCount: number;
  protectionUsed: boolean;
  onPoke: () => void;
}) {
  const stage = ticoStage(streak);
  const next = nextTicoStage(streak);
  const prevMin = stage.min;
  const pct = next ? ((streak - prevMin) / (next.min - prevMin)) * 100 : 100;
  return (
    <section aria-label="Tico e a sua sequência" className="grid gap-4 overflow-hidden rounded-xl border border-border bg-card p-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:p-5">
      <div className="flex flex-col items-center">
        <div className="relative mb-1 max-w-[15rem] rounded-2xl bg-muted px-3 py-2 text-center text-sm" aria-live="polite">
          {ticoPhrase(mood, name, seed)}
          <span className="absolute -bottom-1.5 left-1/2 size-3 -translate-x-1/2 rotate-45 bg-muted" aria-hidden />
        </div>
        <Tico stage={stage.id} mood={mood} anim={anim} size={170} onClick={onPoke} label={`Tico, o sobrinho da Rutte (${stage.name}). Toque para ele falar.`} />
      </div>

      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
          <p className={cn('flex items-center gap-2 text-4xl font-bold tabular-nums', streak > 0 ? 'text-primary dark:text-neon' : 'text-foreground/40')}>
            <Flame className="size-9" aria-hidden /> {streak}
          </p>
          <p className="pb-1 text-sm text-foreground/60">{streak === 1 ? 'dia seguido' : 'dias seguidos'} com hábitos feitos</p>
        </div>

        <div>
          <p className="text-sm">
            <strong>Tico {stage.name.toLowerCase()}</strong> <span className="text-foreground/60">· {stage.desc}</span>
          </p>
          {next ? (
            <>
              <Progress value={pct} className="mt-2 h-2" label="Progresso até a próxima evolução" />
              <p className="mt-1 text-xs text-foreground/55">
                Faltam {next.min - streak} {next.min - streak === 1 ? 'dia' : 'dias'} para ele virar <strong>{next.name}</strong>
              </p>
            </>
          ) : (
            <p className="mt-1 text-xs text-foreground/55">Nível máximo. A tia Rutte está orgulhosa!</p>
          )}
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 font-medium">
            {dueCount === 0 ? 'Hoje é folga' : `${doneCount} de ${dueCount} feitos hoje`}
          </span>
          <span
            className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium', protectionUsed ? 'bg-muted text-foreground/55' : 'bg-primary/10 text-primary dark:text-neon')}
            title="Uma vez por semana, um dia sem hábitos não quebra a sequência"
          >
            <ShieldCheck className="size-3.5" aria-hidden /> {protectionUsed ? 'Proteção da semana usada' : 'Proteção da semana disponível'}
          </span>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------- Calendário ----------------------------------- */

export function HabitCalendar({ habits, protectedDays }: { habits: Habit[]; protectedDays: Set<string> }) {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const days = eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) });
  const lead = getDay(days[0]);
  const todayIso = iso(new Date());
  const perfect = days.filter((d) => dayStatus(habits, d) === 'perfeito').length;
  return (
    <section aria-labelledby="hb-cal" className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 id="hb-cal" className="font-bold first-letter:uppercase">
            {format(month, "MMMM 'de' yyyy", { locale: ptBR })}
          </h2>
          <p className="text-xs text-foreground/55">
            {perfect} {perfect === 1 ? 'dia perfeito' : 'dias perfeitos'}
          </p>
        </div>
        <div className="flex gap-1">
          <button type="button" onClick={() => setMonth((m) => subMonths(m, 1))} className="grid size-8 place-items-center rounded-lg hover:bg-muted" aria-label="Mês anterior">
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setMonth((m) => addMonths(m, 1))}
            disabled={isSameMonth(month, new Date())}
            className="grid size-8 place-items-center rounded-lg hover:bg-muted disabled:opacity-30"
            aria-label="Próximo mês"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase text-foreground/45">
        {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {Array.from({ length: lead }, (_, i) => (
          <span key={`v${i}`} />
        ))}
        {days.map((d) => {
          const k = iso(d);
          const s = protectedDays.has(k) ? 'protegido' : dayStatus(habits, d);
          const label = { perfeito: 'tudo feito', parcial: 'parte feita', vazio: 'nada feito', folga: 'folga', protegido: 'salvo pela proteção', futuro: 'ainda não chegou', antes: 'antes dos hábitos' }[s];
          return (
            <span
              key={k}
              title={`${format(d, "d 'de' MMMM", { locale: ptBR })}: ${label}`}
              aria-label={`${format(d, "d 'de' MMMM", { locale: ptBR })}: ${label}`}
              className={cn(
                'relative grid aspect-square place-items-center rounded-lg text-xs font-semibold tabular-nums',
                s === 'perfeito' && 'bg-primary text-white',
                s === 'parcial' && 'bg-primary/25 text-foreground',
                s === 'vazio' && 'border border-border text-foreground/45',
                s === 'protegido' && 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
                (s === 'folga' || s === 'futuro' || s === 'antes') && 'text-foreground/30',
                k === todayIso && 'ring-2 ring-primary/60 ring-offset-1 ring-offset-card',
              )}
            >
              {s === 'protegido' ? <ShieldCheck className="size-3.5" aria-hidden /> : format(d, 'd')}
              {s === 'perfeito' && <Star className="absolute -right-0.5 -top-0.5 size-2.5 fill-amber-400 text-amber-400" aria-hidden />}
            </span>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-foreground/55">
        <span className="flex items-center gap-1">
          <span className="size-2.5 rounded bg-primary" aria-hidden /> Tudo feito
        </span>
        <span className="flex items-center gap-1">
          <span className="size-2.5 rounded bg-primary/25" aria-hidden /> Parte feita
        </span>
        <span className="flex items-center gap-1">
          <ShieldCheck className="size-3 text-sky-600" aria-hidden /> Salvo pela proteção
        </span>
      </div>
    </section>
  );
}

/* ------------------------------------- Selos ------------------------------------- */

export function HabitBadges({ badges }: { badges: Badge[] }) {
  const got = badges.filter((b) => b.got).length;
  return (
    <section aria-labelledby="hb-badges" className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <h2 id="hb-badges" className="font-bold">
        Selos
      </h2>
      <p className="text-xs text-foreground/55">
        {got} de {badges.length} conquistados
      </p>
      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {badges.map((b) => (
          <li key={b.id} className={cn('flex items-center gap-2 rounded-lg p-2', b.got ? 'bg-primary/10' : 'bg-muted/50')}>
            <span className={cn('grid size-9 shrink-0 place-items-center rounded-full', b.got ? 'bg-primary text-white' : 'bg-muted text-foreground/35')}>
              {b.got ? <Award className="size-5" aria-hidden /> : <Lock className="size-4" aria-hidden />}
            </span>
            <span className="min-w-0">
              <span className={cn('block truncate text-xs font-semibold', !b.got && 'text-foreground/55')}>{b.title}</span>
              <span className="block truncate text-[11px] text-foreground/50">{b.desc}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------- Cartão do Tico no Início ------------------------------- */

export function TicoCard() {
  const { data: habits = [] } = useHabits();
  const active = habits.filter((h) => !h.archived);
  const ov = overallStreak(active);
  const today = new Date();
  const due = active.filter((h) => dueOn(h, today));
  const done = due.filter((h) => h.log.includes(iso(today))).length;
  const mood = active.length ? ticoMood(active, ov.broken) : 'ok';
  return (
    <Link
      to="/habits"
      className="group flex items-center gap-3 rounded-xl border border-border bg-card p-3 pr-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
    >
      <Tico stage={ticoStage(ov.streak).id} mood={mood} size={72} label="Tico, o sobrinho da Rutte" />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">
          {!active.length ? 'O Tico ainda é bebê' : ov.streak > 0 ? `${ov.streak} ${ov.streak === 1 ? 'dia seguido' : 'dias seguidos'}` : 'Bora começar a sequência?'}
        </span>
        <span className="block text-sm text-foreground/60">
          {!active.length ? 'Crie um hábito para ele crescer' : due.length === 0 ? 'Hoje é folga dos hábitos' : done === due.length ? 'Hábitos de hoje feitos!' : `${done} de ${due.length} hábitos feitos hoje`}
        </span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-foreground/30 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
    </Link>
  );
}
