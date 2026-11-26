import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ArrowLeft, ArrowRight, CalendarRange, ChevronDown, CircleCheck, CircleHelp, FlaskConical, History, Kanban, ListTodo, Plus, Rocket, Target, X, type LucideIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Tour, type TourStep } from '@/components/tour/tour';
import { createPortal } from 'react-dom';
import { Navigate } from 'react-router-dom';
import { RutteLogo } from '@/components/brand/rutte';
import { Button } from '@/components/ui/button';
import { Input, Label, Progress, Textarea } from '@/components/ui/form-controls';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/sheet';
import { useCloseSprint, useScopedTasks, useSprints, useStartSprint, useTasks, useUpdateTask } from '@/hooks/use-data';
import { useLabs } from '@/lib/labs';
import { comparePriorityThenTime, isClosed, todayISO } from '@/lib/task-utils';
import { cn } from '@/lib/utils';
import { useUI } from '@/store/ui';
import type { Sprint, Task, TaskStatus } from '@/types';

/* ----------------------------------- Regras ----------------------------------- */

const SIZES = [
  { pts: 1, label: 'P', name: 'Pequeno' },
  { pts: 3, label: 'M', name: 'Médio' },
  { pts: 5, label: 'G', name: 'Grande' },
] as const;
const ptsOf = (t: Task) => t.points ?? 1;

type Col = 'afazer' | 'fazendo' | 'feito';
const COLS: { id: Col; label: string; status: TaskStatus }[] = [
  { id: 'afazer', label: 'A fazer', status: 'NOT_STARTED' },
  { id: 'fazendo', label: 'Fazendo', status: 'IN_PROGRESS' },
  { id: 'feito', label: 'Feito', status: 'COMPLETED' },
];
const colOf = (t: Task): Col => (t.status === 'COMPLETED' ? 'feito' : t.status === 'IN_PROGRESS' ? 'fazendo' : 'afazer');
const day = (iso: string) => format(parseISO(iso), "d 'de' MMM", { locale: ptBR });

/* ----------------------------------- Peças ----------------------------------- */

function SizePicker({ task }: { task: Task }) {
  const update = useUpdateTask();
  return (
    <div className="flex shrink-0 gap-0.5" role="group" aria-label={`Tamanho de ${task.title}`}>
      {SIZES.map((s) => (
        <button
          key={s.pts}
          type="button"
          title={`${s.name} (${s.pts} ${s.pts === 1 ? 'ponto' : 'pontos'})`}
          aria-pressed={task.points === s.pts}
          onClick={() => update.mutate({ id: task.id, patch: { points: s.pts } })}
          className={cn(
            'grid size-7 place-items-center rounded-md text-xs font-bold transition-colors',
            task.points === s.pts ? 'bg-primary text-white' : 'bg-muted text-foreground/55 hover:text-foreground',
          )}
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}

function TabButton({ on, onClick, icon: Icon, label, tour }: { on: boolean; onClick: () => void; icon: LucideIcon; label: string; tour: string }) {
  return (
    <button
      type="button"
      data-tour={tour}
      role="tab"
      aria-selected={on}
      onClick={onClick}
      className={cn('inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold', on ? 'bg-primary text-white' : 'text-foreground/65 hover:text-foreground')}
    >
      <Icon className="size-4" aria-hidden /> {label}
    </button>
  );
}

/* --------------------------------- Começar sprint --------------------------------- */

function StartSprint({ onStarted }: { onStarted: () => void }) {
  const start = useStartSprint();
  const [goal, setGoal] = useState('');
  const [weeks, setWeeks] = useState<1 | 2>(1);
  const end = format(addDays(new Date(), weeks * 7 - 1), 'yyyy-MM-dd');
  return (
    <section data-tour="sp-main" className="mx-auto max-w-lg rounded-xl border border-border bg-card p-5 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-xl bg-primary/10 text-primary dark:text-neon">
        <Rocket className="size-6" aria-hidden />
      </span>
      <h2 className="mt-3 text-lg font-bold">Comece uma sprint</h2>
      <p className="mt-1 text-sm text-foreground/60">Um ciclo curto com um objetivo claro. Depois você escolhe no backlog o que entra nela.</p>
      <form
        className="mt-4 space-y-3 text-left"
        onSubmit={(e) => {
          e.preventDefault();
          start.mutate({ goal: goal.trim(), start: todayISO(), end }, { onSuccess: onStarted });
        }}
      >
        <div>
          <Label htmlFor="sp-goal">Objetivo da sprint</Label>
          <Input id="sp-goal" value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Ex.: Fechar os pedidos da Olympikus" maxLength={120} />
        </div>
        <div>
          <Label>Duração</Label>
          <div className="flex gap-2">
            {([1, 2] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setWeeks(w)}
                aria-pressed={weeks === w}
                className={cn('h-10 flex-1 rounded-xl border text-sm font-semibold', weeks === w ? 'border-primary bg-primary text-white' : 'border-border hover:bg-muted')}
              >
                {w} semana{w > 1 ? 's' : ''}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-foreground/50">
            De hoje até {day(end)}.
          </p>
        </div>
        <Button type="submit" className="w-full" disabled={start.isPending}>
          <Rocket /> Começar sprint
        </Button>
      </form>
    </section>
  );
}

/* --------------------------------- Encerrar sprint --------------------------------- */

function CloseSprintDialog({ sprint, tasks, open, onOpenChange }: { sprint: Sprint; tasks: Task[]; open: boolean; onOpenChange: (v: boolean) => void }) {
  const close = useCloseSprint();
  const [good, setGood] = useState('');
  const [bad, setBad] = useState('');
  const [change, setChange] = useState('');
  const done = tasks.filter((t) => t.status === 'COMPLETED');
  const left = tasks.filter((t) => !isClosed(t));
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] max-w-lg overflow-y-auto">
        <DialogTitle className="text-lg font-bold">Encerrar a Sprint {sprint.number}</DialogTitle>
        <DialogDescription className="mt-1 text-sm text-foreground/60">Revisão do que foi entregue e uma retrospectiva rápida.</DialogDescription>

        <div className="mt-4 grid grid-cols-2 gap-2 text-center">
          <div className="rounded-lg bg-muted/60 p-3">
            <p className="text-2xl font-bold tabular-nums">{done.reduce((n, t) => n + ptsOf(t), 0)}</p>
            <p className="text-xs text-foreground/60">pontos entregues ({done.length} afazeres)</p>
          </div>
          <div className="rounded-lg bg-muted/60 p-3">
            <p className="text-2xl font-bold tabular-nums">{left.length}</p>
            <p className="text-xs text-foreground/60">não terminados (voltam para o backlog)</p>
          </div>
        </div>

        <form
          className="mt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            close.mutate({ id: sprint.id, retro: { good: good.trim(), bad: bad.trim(), change: change.trim() } }, { onSuccess: () => onOpenChange(false) });
          }}
        >
          <div>
            <Label htmlFor="rt-good">O que foi bem?</Label>
            <Textarea id="rt-good" value={good} onChange={(e) => setGood(e.target.value)} className="min-h-[56px]" />
          </div>
          <div>
            <Label htmlFor="rt-bad">O que atrapalhou?</Label>
            <Textarea id="rt-bad" value={bad} onChange={(e) => setBad(e.target.value)} className="min-h-[56px]" />
          </div>
          <div>
            <Label htmlFor="rt-change">O que vou mudar na próxima?</Label>
            <Textarea id="rt-change" value={change} onChange={(e) => setChange(e.target.value)} className="min-h-[56px]" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={close.isPending}>
              <CircleCheck /> Encerrar sprint
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ----------------------------------- Quadro ----------------------------------- */

function SprintCard({ task, col }: { task: Task; col: Col }) {
  const update = useUpdateTask();
  const openTask = useUI((s) => s.openTask);
  const i = COLS.findIndex((c) => c.id === col);
  const move = (d: number) => update.mutate({ id: task.id, patch: { status: COLS[i + d].status } });
  return (
    <li className="rounded-lg border border-border bg-background p-3">
      <button type="button" onClick={() => openTask(task.id)} className={cn('block w-full text-left text-sm font-medium hover:text-primary', col === 'feito' && 'text-foreground/50 line-through')}>
        {task.title}
      </button>
      <p className="mt-0.5 text-xs text-foreground/50">Prazo {day(task.dueDate)}</p>
      <div className="mt-2 flex items-center gap-1">
        <SizePicker task={task} />
        <span className="flex-1" />
        <Button variant="ghost" size="icon-sm" aria-label="Tirar da sprint" title="Tirar da sprint (volta ao backlog)" onClick={() => update.mutate({ id: task.id, patch: { sprintId: undefined } })}>
          <X />
        </Button>
        <Button variant="outline" size="icon-sm" aria-label="Voltar uma coluna" disabled={i === 0} onClick={() => move(-1)}>
          <ArrowLeft />
        </Button>
        <Button variant="outline" size="icon-sm" aria-label="Avançar uma coluna" disabled={i === COLS.length - 1} onClick={() => move(1)}>
          <ArrowRight />
        </Button>
      </div>
    </li>
  );
}

function SprintBoard({ sprint, tasks, velocity, onPlan }: { sprint: Sprint; tasks: Task[]; velocity: number | null; onPlan: () => void }) {
  const [closing, setClosing] = useState(false);
  const total = tasks.reduce((n, t) => n + ptsOf(t), 0);
  const done = tasks.filter((t) => t.status === 'COMPLETED').reduce((n, t) => n + ptsOf(t), 0);
  const daysLeft = differenceInCalendarDays(parseISO(sprint.end), new Date());
  return (
    <div className="space-y-4">
      <section data-tour="sp-main" className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-foreground/55">
              Sprint {sprint.number} · {day(sprint.start)} a {day(sprint.end)}
            </p>
            <h2 className="mt-0.5 flex items-center gap-2 text-lg font-bold">
              <Target className="size-5 shrink-0 text-primary dark:text-neon" aria-hidden /> {sprint.goal || 'Sem objetivo definido'}
            </h2>
          </div>
          <span className={cn('shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold', daysLeft < 0 ? 'bg-primary text-white' : 'bg-muted text-foreground/70')}>
            {daysLeft < 0 ? 'Prazo da sprint passou' : daysLeft === 0 ? 'Último dia' : `Faltam ${daysLeft} ${daysLeft === 1 ? 'dia' : 'dias'}`}
          </span>
        </div>
        <div className="mt-4">
          <div className="mb-1.5 flex justify-between text-sm tabular-nums">
            <span>
              <strong>{done}</strong> de {total} pontos feitos
            </span>
            {velocity !== null && <span className="text-foreground/55">sua média: {velocity} pts</span>}
          </div>
          <Progress value={total ? (done / total) * 100 : 0} label="Pontos feitos na sprint" />
          {velocity !== null && total > velocity * 1.2 && <p className="mt-2 text-xs text-primary dark:text-neon">Você planejou mais do que costuma entregar ({velocity} pts por sprint).</p>}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={onPlan}>
            <Plus /> Adicionar do backlog
          </Button>
          <Button size="sm" data-tour="sp-close" onClick={() => setClosing(true)}>
            <CircleCheck /> Encerrar sprint
          </Button>
        </div>
      </section>

      {tasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-foreground/60">
          A sprint está vazia. <button type="button" onClick={onPlan} className="font-semibold text-primary hover:underline dark:text-neon">Escolha no backlog</button> o que vai entrar nela.
        </div>
      ) : (
        <div data-tour="sp-board" className="grid gap-3 md:grid-cols-3">
          {COLS.map((c) => {
            const items = tasks.filter((t) => colOf(t) === c.id).sort(comparePriorityThenTime);
            return (
              <section key={c.id} aria-label={c.label} className="rounded-xl border border-border bg-card p-3">
                <h3 className="mb-2 flex items-center justify-between px-1 text-sm font-bold">
                  {c.label}
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold tabular-nums text-foreground/60">{items.reduce((n, t) => n + ptsOf(t), 0)} pts</span>
                </h3>
                {items.length ? (
                  <ul className="space-y-2">
                    {items.map((t) => (
                      <SprintCard key={t.id} task={t} col={c.id} />
                    ))}
                  </ul>
                ) : (
                  <p className="px-1 py-4 text-center text-xs text-foreground/40">Nada aqui</p>
                )}
              </section>
            );
          })}
        </div>
      )}

      <CloseSprintDialog sprint={sprint} tasks={tasks} open={closing} onOpenChange={setClosing} />
    </div>
  );
}

/* ----------------------------------- Backlog ----------------------------------- */

function Backlog({ tasks, active, inSprint }: { tasks: Task[]; active: Sprint | null; inSprint: number }) {
  const update = useUpdateTask();
  const openTask = useUI((s) => s.openTask);
  return (
    <div className="space-y-3">
      <p className="text-sm text-foreground/60">
        Tudo o que está em aberto e ainda não entrou numa sprint. Dê um tamanho (P, M ou G) e coloque na sprint o que você vai fazer agora.
        {active && (
          <>
            {' '}
            Na Sprint {active.number}: <strong className="text-foreground">{inSprint} pontos</strong>.
          </>
        )}
      </p>
      {tasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-foreground/60">O backlog está vazio. Crie afazeres e eles aparecem aqui.</div>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {tasks.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
              <button type="button" onClick={() => openTask(t.id)} className="min-w-0 flex-1 basis-48 text-left">
                <span className="block truncate text-sm font-medium hover:text-primary">{t.title}</span>
                <span className="text-xs text-foreground/50">Prazo {day(t.dueDate)}</span>
              </button>
              <SizePicker task={t} />
              {active && (
                <Button size="sm" variant="outline" onClick={() => update.mutate({ id: t.id, patch: { sprintId: active.id } })}>
                  <Plus /> Sprint
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ----------------------------------- Histórico ----------------------------------- */

function SprintHistory({ sprints }: { sprints: Sprint[] }) {
  if (!sprints.length) return <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-foreground/60">As sprints encerradas aparecem aqui, com o que foi entregue e a retrospectiva.</div>;
  return (
    <ul className="space-y-3">
      {sprints.map((s) => (
        <li key={s.id}>
          <details className="group rounded-xl border border-border bg-card">
            <summary className="flex cursor-pointer list-none items-center gap-3 p-4">
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">
                  Sprint {s.number} <span className="font-normal text-foreground/55">· {day(s.start)} a {day(s.end)}</span>
                </span>
                <span className="block truncate text-sm text-foreground/60">{s.goal || 'Sem objetivo'}</span>
              </span>
              <span className="shrink-0 text-right text-sm tabular-nums">
                <strong>{s.done ?? 0}</strong>/{s.planned ?? 0} pts
              </span>
              <ChevronDown className="size-4 shrink-0 text-foreground/45 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <div className="space-y-3 border-t border-border p-4 text-sm">
              {!!s.doneTitles?.length && (
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-foreground/55">Entregue</p>
                  <ul className="space-y-0.5">
                    {s.doneTitles.map((t, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <CircleCheck className="mt-0.5 size-3.5 shrink-0 text-primary dark:text-neon" aria-hidden /> {t}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {s.retro && (s.retro.good || s.retro.bad || s.retro.change) && (
                <dl className="grid gap-2 sm:grid-cols-3">
                  {(
                    [
                      ['Foi bem', s.retro.good],
                      ['Atrapalhou', s.retro.bad],
                      ['Vou mudar', s.retro.change],
                    ] as const
                  ).map(([l, v]) => (
                    <div key={l} className="rounded-lg bg-muted/50 p-2.5">
                      <dt className="text-xs font-semibold text-foreground/55">{l}</dt>
                      <dd className="mt-0.5 whitespace-pre-wrap">{v || '—'}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}

/* ----------------------------------- Tutorial ----------------------------------- */

const TOUR_KEY = 'rutte:sprints-tour';
/** Sem sprint em andamento, o quadro e o botão de encerrar ainda não existem: esses passos viram cartões no centro. */
const tourSteps = (hasSprint: boolean): TourStep[] => [
  {
    title: 'Scrum pessoal na Rutte',
    text: 'Em vez de uma lista sem fim, você trabalha em ciclos curtos: escolhe o que fazer, faz, e no fim olha o que deu certo. O ciclo é: Backlog → Sprint → Quadro → Encerrar.',
  },
  {
    target: '[data-tour="sp-tab-backlog"]',
    title: '1. Backlog: tudo o que você precisa fazer',
    text: 'Aqui aparecem seus afazeres em aberto. Dê um tamanho a cada um: P (pequeno, 1 ponto), M (médio, 3) ou G (grande, 5). Depois toque em "+ Sprint" no que vai fazer agora.',
  },
  {
    target: '[data-tour="sp-tab-sprint"]',
    title: '2. Sprint: o ciclo da semana',
    text: 'Uma sprint dura 1 ou 2 semanas e tem um objetivo claro, como "Fechar os pedidos da semana". Só existe uma sprint por vez.',
  },
  {
    target: '[data-tour="sp-main"]',
    title: 'Comece ou acompanhe por aqui',
    text: 'Sem sprint, este é o lugar para escrever o objetivo e escolher a duração. Com sprint em andamento, mostra os dias que faltam e quantos pontos você já fez.',
  },
  {
    target: hasSprint ? '[data-tour="sp-board"]' : undefined,
    title: '3. Quadro: A fazer, Fazendo e Feito',
    text: 'Mova cada afazer com as setas. Ao chegar em Feito, ele fica concluído em toda a Rutte. O X tira o afazer da sprint e devolve ao backlog.',
  },
  {
    target: hasSprint ? '[data-tour="sp-close"]' : undefined,
    title: '4. Encerrar a sprint',
    text: 'No último dia, encerre: você vê o que entregou e responde 3 perguntas rápidas (o que foi bem, o que atrapalhou, o que vai mudar). O que não terminou volta para o backlog.',
  },
  {
    target: '[data-tour="sp-tab-hist"]',
    title: '5. Histórico e a sua média',
    text: 'Cada sprint fica guardada com o que foi entregue e a retrospectiva. Com o tempo, a Rutte calcula a sua média de pontos e avisa quando você planejar mais do que costuma entregar.',
  },
  {
    title: 'Rotina sugerida',
    text: 'Segunda: 10 minutos para escolher no backlog o que entra na sprint. Todo dia: mova os cartões no quadro. Último dia: encerre e faça a retrospectiva. Toque em "Como funciona" sempre que quiser rever.',
  },
];

/* ------------------------------------ Página ------------------------------------ */

type Tab = 'sprint' | 'backlog' | 'historico';

export function SprintsPage() {
  const labs = useLabs();
  const { data: sprints = [] } = useSprints();
  const { data: allTasks = [] } = useTasks();
  const { data: scoped = [] } = useScopedTasks();
  const [tab, setTab] = useState<Tab>('sprint');
  const [tour, setTour] = useState(false);
  // primeira visita: mostra o tutorial sozinho
  useEffect(() => {
    if (!labs) return;
    try {
      if (!localStorage.getItem(TOUR_KEY)) {
        const h = setTimeout(() => setTour(true), 600);
        return () => clearTimeout(h);
      }
    } catch {
      /* sem armazenamento: não abre sozinho */
    }
  }, [labs]);
  const endTour = () => {
    setTour(false);
    try {
      localStorage.setItem(TOUR_KEY, '1');
    } catch {
      /* ignora */
    }
  };

  const active = sprints.find((s) => s.status === 'ativa') ?? null;
  const closed = sprints.filter((s) => s.status === 'encerrada');
  const sprintTasks = useMemo(() => (active ? allTasks.filter((t) => t.sprintId === active.id && t.status !== 'CANCELLED') : []), [allTasks, active]);
  const backlog = useMemo(() => scoped.filter((t) => !isClosed(t) && (!t.sprintId || t.sprintId !== active?.id)).sort(comparePriorityThenTime), [scoped, active]);
  const velocity = useMemo(() => {
    const last = closed.slice(0, 3);
    return last.length ? Math.round(last.reduce((n, s) => n + (s.done ?? 0), 0) / last.length) : null;
  }, [closed]);

  if (!labs) return <Navigate to="/" replace />;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center gap-4">
        <RutteLogo className="w-12 shrink-0 sm:w-14" />
        <div className="min-w-0 flex-1">
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold tracking-tight sm:text-3xl">
            <Kanban className="size-7 text-primary" aria-hidden /> Sprints
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary dark:text-neon">
              <FlaskConical className="size-3.5" aria-hidden /> Teste · só você vê
            </span>
          </h1>
          <p className="mt-1 max-w-2xl text-foreground/60">Scrum pessoal: escolha o que fazer em ciclos curtos, acompanhe no quadro e veja o quanto você entrega.</p>
        </div>
        <Button variant="outline" onClick={() => (setTab('sprint'), setTour(true))}>
          <CircleHelp /> Como funciona
        </Button>
      </header>

      <div role="tablist" aria-label="Seções" className="inline-flex flex-wrap gap-1 rounded-xl border border-border bg-card p-1">
        <TabButton on={tab === 'sprint'} onClick={() => setTab('sprint')} icon={CalendarRange} label={active ? `Sprint ${active.number}` : 'Sprint atual'} tour="sp-tab-sprint" />
        <TabButton on={tab === 'backlog'} onClick={() => setTab('backlog')} icon={ListTodo} label={`Backlog (${backlog.length})`} tour="sp-tab-backlog" />
        <TabButton on={tab === 'historico'} onClick={() => setTab('historico')} icon={History} label="Histórico" tour="sp-tab-hist" />
      </div>

      <div role="tabpanel">
        {tab === 'sprint' &&
          (active ? <SprintBoard sprint={active} tasks={sprintTasks} velocity={velocity} onPlan={() => setTab('backlog')} /> : <StartSprint onStarted={() => setTab('backlog')} />)}
        {tab === 'backlog' && <Backlog tasks={backlog} active={active} inSprint={sprintTasks.reduce((n, t) => n + ptsOf(t), 0)} />}
        {tab === 'historico' && <SprintHistory sprints={closed} />}
      </div>

      {/* fora da área animada da página (o transform dela desloca o destaque) */}
      {tour && createPortal(<Tour steps={tourSteps(!!active && tab === 'sprint')} onFinish={endTour} />, document.body)}
    </div>
  );
}
