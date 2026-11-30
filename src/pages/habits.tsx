import { format, subDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Check, ChartPie, Flame, Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { RutteLogo } from '@/components/brand/rutte';
import { HabitBadges, HabitCalendar, TicoHero } from '@/components/habits/habit-widgets';
import { Tico } from '@/components/habits/tico';
import { Button } from '@/components/ui/button';
import { askConfirm } from '@/components/ui/confirm';
import { Input, Label, Select } from '@/components/ui/form-controls';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/sheet';
import { useDeleteHabit, useHabits, useSaveHabit, useToggleHabit, useUser, useWheelAssessments } from '@/hooks/use-data';
import { celebrate } from '@/lib/fx';
import { badgesFor, bestStreak, currentStreak, dueOn, HABIT_IDEAS, iso, overallStreak, rate30, ticoMood, ticoStage, WEEKDAYS } from '@/lib/habits';
import { firstName } from '@/lib/onboarding';
import { LIFE_AREA_BY_ID, LIFE_AREAS } from '@/lib/life-areas';
import { cn } from '@/lib/utils';
import type { Habit, LifeAreaId } from '@/types';

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const WORKDAYS = [1, 2, 3, 4, 5];

/* ----------------------------------- Formulário ----------------------------------- */

function HabitForm({ open, onOpenChange, habit, preset }: { open: boolean; onOpenChange: (v: boolean) => void; habit?: Habit; preset?: { title: string; area?: LifeAreaId } }) {
  const save = useSaveHabit();
  const remove = useDeleteHabit();
  const [title, setTitle] = useState('');
  const [area, setArea] = useState<LifeAreaId | ''>('');
  const [days, setDays] = useState<number[]>(ALL_DAYS);
  useEffect(() => {
    if (!open) return;
    setTitle(habit?.title ?? preset?.title ?? '');
    setArea(habit?.area ?? preset?.area ?? '');
    setDays(habit?.days ?? ALL_DAYS);
  }, [open, habit?.id, preset?.title]);

  const toggleDay = (d: number) => setDays((ds) => (ds.includes(d) ? (ds.length > 1 ? ds.filter((x) => x !== d) : ds) : [...ds, d].sort()));
  const submit = () => {
    if (!title.trim()) return toast.error('Dê um nome ao hábito');
    save.mutate(
      { ...(habit ? { id: habit.id } : {}), title: title.trim(), area: area || undefined, days },
      {
        onSuccess: () => {
          toast.success(habit ? 'Hábito atualizado' : 'Hábito criado', { description: title.trim() });
          onOpenChange(false);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogTitle className="text-lg font-bold">{habit ? 'Editar hábito' : 'Novo hábito'}</DialogTitle>
        <DialogDescription className="mt-1 text-sm text-foreground/60">Algo pequeno que você quer fazer com frequência.</DialogDescription>
        <form
          className="mt-4 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div>
            <Label htmlFor="hb-title">Hábito</Label>
            <Input id="hb-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Ler 10 páginas" maxLength={80} autoFocus />
          </div>
          <div>
            <Label htmlFor="hb-area">Área da Roda da Vida</Label>
            <Select id="hb-area" value={area} onChange={(e) => setArea(e.target.value as LifeAreaId | '')}>
              <option value="">Nenhuma</option>
              {LIFE_AREAS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Em quais dias</Label>
            <div className="flex gap-1">
              {WEEKDAYS.map((w) => (
                <button
                  key={w.d}
                  type="button"
                  onClick={() => toggleDay(w.d)}
                  aria-pressed={days.includes(w.d)}
                  aria-label={w.label}
                  title={w.label}
                  className={cn('grid h-10 flex-1 place-items-center rounded-lg text-sm font-semibold transition-colors', days.includes(w.d) ? 'bg-primary text-white' : 'bg-muted text-foreground/55 hover:text-foreground')}
                >
                  {w.short}
                </button>
              ))}
            </div>
            <div className="mt-2 flex gap-2 text-xs">
              <button type="button" onClick={() => setDays(ALL_DAYS)} className="font-semibold text-primary hover:underline dark:text-neon">
                Todo dia
              </button>
              <button type="button" onClick={() => setDays(WORKDAYS)} className="font-semibold text-primary hover:underline dark:text-neon">
                Segunda a sexta
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {habit && (
              <Button
                type="button"
                variant="ghost"
                className="hover:text-primary"
                onClick={async () => {
                  if (await askConfirm({ title: `Excluir "${habit.title}"?`, message: 'A sequência e o histórico serão apagados.', confirmLabel: 'Excluir', danger: true })) {
                    remove.mutate(habit.id);
                    onOpenChange(false);
                  }
                }}
              >
                <Trash2 /> Excluir
              </Button>
            )}
            <span className="flex-1" />
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {habit ? 'Salvar' : 'Criar hábito'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------ Cartão ------------------------------------ */

function HabitCard({ habit, onEdit, onToggled }: { habit: Habit; onEdit: () => void; onToggled: (done: boolean) => void }) {
  const toggle = useToggleHabit();
  const today = new Date();
  const todayIso = iso(today);
  const doneToday = habit.log.includes(todayIso);
  const due = dueOn(habit, today);
  const streak = currentStreak(habit);
  const area = habit.area ? LIFE_AREA_BY_ID[habit.area] : undefined;
  const AreaIcon = area?.icon;
  const week = Array.from({ length: 7 }, (_, i) => subDays(today, 6 - i));
  const created = habit.createdAt.slice(0, 10);

  const flip = (date: string) => {
    const willBeDone = !habit.log.includes(date);
    toggle.mutate({ id: habit.id, date });
    if (date === todayIso) onToggled(willBeDone);
  };

  return (
    <li className={cn('rounded-xl border bg-card p-4 transition-colors', doneToday ? 'border-primary/40' : 'border-border')}>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => flip(todayIso)}
          aria-pressed={doneToday}
          aria-label={doneToday ? `Desmarcar ${habit.title} de hoje` : `Marcar ${habit.title} como feito hoje`}
          className={cn(
            'grid size-11 shrink-0 place-items-center rounded-full border-2 transition-all active:scale-95',
            doneToday ? 'border-primary bg-primary text-white shadow-neon' : 'border-border text-transparent hover:border-primary/60 hover:text-primary/40',
            !due && !doneToday && 'opacity-50',
          )}
        >
          <Check className="size-5" strokeWidth={3} aria-hidden />
        </button>
        <div className="min-w-0 flex-1">
          <p className={cn('truncate font-semibold', doneToday && 'text-foreground/60')}>{habit.title}</p>
          <p className="flex flex-wrap items-center gap-x-2 text-xs text-foreground/55">
            {area && AreaIcon && (
              <span className="inline-flex items-center gap-1">
                <AreaIcon className="size-3" style={{ color: area.color }} aria-hidden /> {area.short}
              </span>
            )}
            {!due && <span>Hoje é folga</span>}
            {habit.days.length < 7 && due && <span>{habit.days.length}x por semana</span>}
          </p>
        </div>
        <div className={cn('flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-sm font-bold tabular-nums', streak > 0 ? 'bg-primary/10 text-primary dark:text-neon' : 'bg-muted text-foreground/45')} title="Dias seguidos">
          <Flame className="size-4" aria-hidden /> {streak}
        </div>
        <Button variant="ghost" size="icon-sm" aria-label={`Editar ${habit.title}`} onClick={onEdit}>
          <Pencil />
        </Button>
      </div>

      {/* últimos 7 dias */}
      <div className="mt-3 flex items-end justify-between gap-1 pl-14">
        {week.map((d) => {
          const k = iso(d);
          const isDone = habit.log.includes(k);
          const isDue = dueOn(habit, d);
          const before = k < created;
          return (
            <button
              key={k}
              type="button"
              disabled={before}
              onClick={() => flip(k)}
              aria-label={`${format(d, "EEEE, d 'de' MMMM", { locale: ptBR })}: ${isDone ? 'feito' : isDue ? 'não feito' : 'folga'}`}
              className="flex flex-1 flex-col items-center gap-1 disabled:opacity-30"
            >
              <span className="text-[10px] font-semibold uppercase text-foreground/45">{format(d, 'EEEEE', { locale: ptBR })}</span>
              <span
                className={cn(
                  'grid size-7 place-items-center rounded-full text-[11px] font-semibold tabular-nums',
                  isDone ? 'bg-primary text-white' : isDue ? 'border border-border text-foreground/60' : 'text-foreground/30',
                  k === todayIso && !isDone && 'ring-2 ring-primary/40',
                )}
              >
                {format(d, 'd')}
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 pl-14 text-xs text-foreground/50">
        Melhor sequência: {bestStreak(habit)} · Últimos 30 dias: {rate30(habit)}%
      </p>
    </li>
  );
}

/* ------------------------------------ Página ------------------------------------ */

export function HabitsPage() {
  const { data: habits = [] } = useHabits();
  const { data: wheel = [] } = useWheelAssessments();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Habit | undefined>();
  const [preset, setPreset] = useState<{ title: string; area?: LifeAreaId } | undefined>();

  const today = new Date();
  const active = habits.filter((h) => !h.archived);
  const dueToday = active.filter((h) => dueOn(h, today));
  const offToday = active.filter((h) => !dueOn(h, today));
  const doneCount = dueToday.filter((h) => h.log.includes(iso(today))).length;
  const { data: user } = useUser();
  const name = user ? firstName(user.name) : '';

  // Tico: sequência geral, humor, fase e reações
  const ov = useMemo(() => overallStreak(active), [active]);
  const stage = ticoStage(ov.streak);
  const [anim, setAnim] = useState<'hop' | 'dance' | null>(null);
  const [seed, setSeed] = useState(() => Date.now());
  const mood = ticoMood(active, ov.broken);
  const weekStart = iso(subDays(today, (today.getDay() + 6) % 7));
  const protectionUsed = [...ov.protectedDays].some((k) => k >= weekStart);
  const badges = useMemo(() => badgesFor(active), [active]);
  const react = (a: 'hop' | 'dance', ms: number) => {
    setAnim(a);
    setSeed(Date.now());
    window.setTimeout(() => setAnim(null), ms);
  };
  // o Tico evoluiu? comemora uma vez por fase
  useEffect(() => {
    if (!active.length) return;
    try {
      const prev = Number(localStorage.getItem('rutte:tico-stage') ?? -1);
      if (stage.id > prev && prev >= 0) {
        react('dance', 2100);
        celebrate({ count: 70, spread: 100 });
        toast.success(`O Tico evoluiu: ${stage.name}!`, { description: `Ele ${stage.desc}.` });
      }
      localStorage.setItem('rutte:tico-stage', String(stage.id));
    } catch {
      /* sem armazenamento */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage.id, active.length]);

  // áreas mais fracas da última Roda da Vida → sugestões de hábitos
  const suggestions = useMemo(() => {
    const latest = wheel.at(-1);
    const titles = new Set(active.map((h) => h.title.toLowerCase()));
    const areas: LifeAreaId[] = latest ? [...LIFE_AREAS].sort((a, b) => (latest.scores[a.id] ?? 0) - (latest.scores[b.id] ?? 0)).slice(0, 3).map((a) => a.id) : ['saude', 'intelectual', 'financas'];
    return { fromWheel: !!latest, list: areas.flatMap((a) => HABIT_IDEAS[a].filter((t) => !titles.has(t.toLowerCase())).slice(0, 2).map((t) => ({ title: t, area: a }))) };
  }, [wheel, active]);

  const open = (h?: Habit, p?: { title: string; area?: LifeAreaId }) => {
    setEditing(h);
    setPreset(p);
    setFormOpen(true);
  };
  const onToggled = (done: boolean) => {
    if (done && doneCount + 1 === dueToday.length && dueToday.length > 0) {
      react('dance', 2100);
      celebrate({ count: 50, spread: 80 });
      toast.success('Dia completo!', { description: name ? `O Tico está dançando por você, ${name}!` : 'O Tico está dançando por você!' });
    } else if (done) react('hop', 500);
    else setSeed(Date.now());
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center gap-4">
        <RutteLogo className="w-12 shrink-0 sm:w-14" />
        <div className="min-w-0 flex-1">
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight sm:text-3xl">
            <Flame className="size-7 text-primary" aria-hidden /> Hábitos
          </h1>
          <p className="mt-1 max-w-2xl text-foreground/60">
            “Pequenas ações todos os dias mudam a sua vida. Marque o que fez e não deixe a sequência quebrar.” — <strong className="text-foreground">Rutte</strong>
          </p>
        </div>
        <Button onClick={() => open()}>
          <Plus /> Novo hábito
        </Button>
      </header>

      {active.length > 0 && (
        <TicoHero
          streak={ov.streak}
          mood={mood}
          anim={anim}
          name={name}
          seed={seed}
          doneCount={doneCount}
          dueCount={dueToday.length}
          protectionUsed={protectionUsed}
          onPoke={() => react('hop', 500)}
        />
      )}

      {active.length === 0 ? (
        <div className="grid place-items-center gap-2 rounded-xl border border-dashed border-border p-8 text-center">
          <Tico stage={0} mood="ok" size={130} />
          <p className="mt-1 font-semibold">Conheça o Tico, o neto da Rutte</p>
          <p className="max-w-md text-sm text-foreground/60">Ele ainda está no ovo. Crie o seu primeiro hábito e faça um dia: o Tico nasce e vai crescendo com a sua sequência.</p>
          <Button className="mt-2" onClick={() => open()}>
            <Plus /> Novo hábito
          </Button>
        </div>
      ) : (
        <>
          {dueToday.length > 0 && (
            <ul className="grid gap-3 lg:grid-cols-2">
              {dueToday.map((h) => (
                <HabitCard key={h.id} habit={h} onEdit={() => open(h)} onToggled={onToggled} />
              ))}
            </ul>
          )}
          {offToday.length > 0 && (
            <section aria-labelledby="hb-off" className="space-y-3">
              <h2 id="hb-off" className="font-semibold text-foreground/70">
                Folga hoje
              </h2>
              <ul className="grid gap-3 lg:grid-cols-2">
                {offToday.map((h) => (
                  <HabitCard key={h.id} habit={h} onEdit={() => open(h)} onToggled={() => undefined} />
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {active.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-2">
          <HabitCalendar habits={active} protectedDays={ov.protectedDays} />
          <HabitBadges badges={badges} />
        </div>
      )}

      {suggestions.list.length > 0 && (
        <section aria-labelledby="hb-ideas" className="space-y-3">
          <div>
            <h2 id="hb-ideas" className="flex items-center gap-2 text-lg font-bold">
              <ChartPie className="size-5 text-primary dark:text-neon" aria-hidden /> Ideias para você
            </h2>
            <p className="text-sm text-foreground/60">
              {suggestions.fromWheel ? (
                'Para as áreas mais fracas da sua última Roda da Vida.'
              ) : (
                <>
                  Faça a{' '}
                  <Link to="/life" className="font-semibold text-primary hover:underline dark:text-neon">
                    Roda da Vida
                  </Link>{' '}
                  para receber ideias para as suas áreas mais fracas.
                </>
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {suggestions.list.map((s) => {
              const a = LIFE_AREA_BY_ID[s.area];
              const Icon = a.icon;
              return (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => open(undefined, s)}
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm transition-colors hover:border-primary/50"
                >
                  <Icon className="size-4 shrink-0" style={{ color: a.color }} aria-hidden />
                  {s.title}
                  <Plus className="size-3.5 text-foreground/40" aria-hidden />
                </button>
              );
            })}
          </div>
        </section>
      )}

      <HabitForm open={formOpen} onOpenChange={setFormOpen} habit={editing} preset={preset} />
    </div>
  );
}
