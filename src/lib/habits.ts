/** Hábitos: contas de sequência e ideias por área da Roda da Vida. */
import { addDays, format, parseISO, subDays } from 'date-fns';
import type { Habit, LifeAreaId } from '@/types';

export const iso = (d: Date) => format(d, 'yyyy-MM-dd');

export const WEEKDAYS = [
  { d: 0, short: 'D', label: 'Domingo' },
  { d: 1, short: 'S', label: 'Segunda' },
  { d: 2, short: 'T', label: 'Terça' },
  { d: 3, short: 'Q', label: 'Quarta' },
  { d: 4, short: 'Q', label: 'Quinta' },
  { d: 5, short: 'S', label: 'Sexta' },
  { d: 6, short: 'S', label: 'Sábado' },
];

/** O hábito vale neste dia? */
export const dueOn = (h: Habit, date: Date) => h.days.includes(date.getDay());

/** Dias seguidos feitos (contando só os dias em que o hábito vale). Hoje ainda em aberto não quebra a sequência. */
export function currentStreak(h: Habit, today = new Date()): number {
  const done = new Set(h.log);
  const start = parseISO(h.createdAt.slice(0, 10));
  let d = today;
  if (!done.has(iso(d))) d = subDays(d, 1);
  let n = 0;
  for (let i = 0; i < 800 && d >= subDays(start, 1); i++, d = subDays(d, 1)) {
    if (!dueOn(h, d)) continue;
    if (done.has(iso(d))) n++;
    else break;
  }
  return n;
}

/** Maior sequência já feita. */
export function bestStreak(h: Habit): number {
  if (!h.log.length) return 0;
  const done = new Set(h.log);
  const first = parseISO([...h.log].sort()[0]);
  let best = 0;
  let run = 0;
  for (let d = first; d <= new Date(); d = addDays(d, 1)) {
    if (!dueOn(h, d)) continue;
    if (done.has(iso(d))) best = Math.max(best, ++run);
    else if (iso(d) !== iso(new Date())) run = 0;
  }
  return best;
}

/** % dos dias em que valia nos últimos 30 dias (desde a criação). */
export function rate30(h: Habit, today = new Date()): number {
  const done = new Set(h.log);
  const created = h.createdAt.slice(0, 10);
  let due = 0;
  let ok = 0;
  for (let i = 0; i < 30; i++) {
    const d = subDays(today, i);
    if (iso(d) < created) break;
    if (!dueOn(h, d)) continue;
    due++;
    if (done.has(iso(d))) ok++;
  }
  return due ? Math.round((ok / due) * 100) : 0;
}

/** Ideias de hábitos por área da Roda da Vida. */
export const HABIT_IDEAS: Record<LifeAreaId, string[]> = {
  saude: ['Beber 2 litros de água', 'Caminhar 20 minutos', 'Dormir antes das 23h', 'Comer uma fruta'],
  emocional: ['5 minutos de respiração', 'Escrever como estou me sentindo', 'Uma hora sem celular'],
  intelectual: ['Ler 10 páginas', 'Estudar 20 minutos', 'Ouvir um podcast'],
  profissional: ['Revisar a agenda do dia', 'Uma tarefa importante antes do almoço', 'Fechar o dia com a caixa de entrada zerada'],
  financas: ['Anotar os gastos do dia', 'Não comprar por impulso', 'Guardar um valor para o sonho'],
  relacionamentos: ['Um elogio sincero', 'Tempo de qualidade sem celular', 'Perguntar como foi o dia'],
  familia: ['Ligar para alguém da família', 'Jantar juntos', 'Brincar com as crianças'],
  social: ['Mandar mensagem para um amigo', 'Combinar um encontro'],
  espiritualidade: ['Oração da manhã', 'Leitura bíblica', 'Gratidão antes de dormir'],
  lazer: ['Fazer algo só por prazer', 'Uma hora de hobby', 'Passeio ao ar livre'],
};

/* --------------------- Sequência geral (Tico, o sobrinho da Rutte) --------------------- */

export type DayStatus = 'perfeito' | 'parcial' | 'vazio' | 'folga' | 'protegido' | 'futuro' | 'antes';

/** Situação de um dia considerando todos os hábitos. */
export function dayStatus(habits: Habit[], date: Date): Exclude<DayStatus, 'protegido'> {
  const k = iso(date);
  if (k > iso(new Date())) return 'futuro';
  const live = habits.filter((h) => !h.archived && h.createdAt.slice(0, 10) <= k);
  if (!live.length) return 'antes';
  const due = live.filter((h) => dueOn(h, date));
  const done = live.filter((h) => h.log.includes(k));
  if (!due.length) return done.length ? 'perfeito' : 'folga';
  const doneDue = due.filter((h) => h.log.includes(k)).length;
  return doneDue === due.length ? 'perfeito' : done.length ? 'parcial' : 'vazio';
}

/** Semana (segunda a domingo) de uma data, para a proteção de sequência. */
const weekKey = (d: Date) => iso(subDays(d, (d.getDay() + 6) % 7));

export interface OverallStreak {
  /** dias seguidos com pelo menos um hábito feito */
  streak: number;
  /** dias salvos pela proteção (1 por semana) */
  protectedDays: Set<string>;
  /** a sequência acabou de quebrar (ontem ficou vazio e não havia proteção) */
  broken: boolean;
}

/**
 * Sequência geral: conta os dias com pelo menos um hábito feito. Folgas não contam nem quebram.
 * Hoje em aberto não quebra. Um dia vazio por semana é salvo pela proteção (não soma, mas não quebra).
 */
export function overallStreak(habits: Habit[], today = new Date()): OverallStreak {
  const protectedDays = new Set<string>();
  const usedWeeks = new Set<string>();
  // proteções só valem se seguram a sequência: ficam pendentes até achar um dia feito mais antigo
  let pending: { day: string; week: string }[] = [];
  let streak = 0;
  let d = today;
  // hoje: conta se já fez algo; em aberto não quebra
  const st = dayStatus(habits, d);
  if (st === 'perfeito' || st === 'parcial') streak++;
  d = subDays(d, 1);
  for (let i = 0; i < 1000; i++, d = subDays(d, 1)) {
    const s = dayStatus(habits, d);
    if (s === 'antes') break;
    if (s === 'folga') continue;
    if (s === 'perfeito' || s === 'parcial') {
      streak++;
      for (const p of pending) protectedDays.add(p.day);
      pending = [];
      continue;
    }
    // dia vazio: a proteção salva um por semana
    const wk = weekKey(d);
    if (!usedWeeks.has(wk)) {
      usedWeeks.add(wk);
      pending.push({ day: iso(d), week: wk });
      continue;
    }
    break;
  }
  const broken = streak === 0 && habits.some((h) => h.log.length > 0);
  return { streak, protectedDays, broken };
}

/** Maior sequência geral já feita (sem proteção, para os selos). */
export function bestOverall(habits: Habit[]): number {
  const all = habits.flatMap((h) => h.log).sort();
  if (!all.length) return 0;
  let best = 0;
  let run = 0;
  for (let d = parseISO(all[0]); iso(d) <= iso(new Date()); d = addDays(d, 1)) {
    const s = dayStatus(habits, d);
    if (s === 'folga') continue;
    if (s === 'perfeito' || s === 'parcial') best = Math.max(best, ++run);
    else if (iso(d) !== iso(new Date())) run = 0;
  }
  return best;
}

/* ----------------------------------- Tico ----------------------------------- */

export type TicoMood = 'ok' | 'happy' | 'done' | 'worried' | 'sad' | 'sleep';

export const TICO_STAGES = [
  { min: 0, id: 0, name: 'Bebê', desc: 'ainda está de chupeta' },
  { min: 1, id: 1, name: 'Pequeno', desc: 'deu os primeiros passos' },
  { min: 3, id: 2, name: 'De mochila', desc: 'começou a ir para a escola' },
  { min: 7, id: 3, name: 'De cachecol', desc: 'ganhou o cachecol que a tia Rutte tricotou' },
  { min: 14, id: 4, name: 'De boné', desc: 'ganhou um boné' },
  { min: 30, id: 5, name: 'Medalhista', desc: 'ganhou uma medalha de ouro' },
  { min: 100, id: 6, name: 'Super Tico', desc: 'virou super-herói' },
] as const;

export const ticoStage = (streak: number) => [...TICO_STAGES].reverse().find((s) => streak >= s.min)!;
export const nextTicoStage = (streak: number) => TICO_STAGES.find((s) => s.min > streak);

const PHRASES: Record<TicoMood, string[]> = {
  ok: ['Bora, {n}? Um hábito de cada vez!', 'A tia Rutte disse que hoje é dia de capricho!', 'Me dá um check aí que eu danço!', 'Tô aqui torcendo por você, {n}!'],
  happy: ['Uhuul! Mais um!', 'Isso aí! A tia vai ficar orgulhosa!', 'Você tá voando hoje, {n}!'],
  done: ['Dia completo! Bora comemorar!', 'Que orgulho! Vou contar pra tia Rutte!', 'Sequência garantida! Você é demais!'],
  worried: ['Ei, {n}... já passou das 20h! Falta pouco!', 'Não deixa nossa sequência cair, vai!', 'A tia sempre diz: antes de dormir, termina o que começou.'],
  sad: ['A sequência caiu... mas eu não desisto de você.', 'Chuva passa. A tia diz que todo dia é dia de recomeçar!'],
  sleep: ['Zzz... hoje é folga. Descansa também!', 'A tia mandou eu dormir cedo hoje. Zzz...'],
};

export const ticoPhrase = (mood: TicoMood, name: string, seed = Date.now()) => {
  const list = PHRASES[mood];
  return list[Math.abs(Math.floor(seed / 1000)) % list.length].replace('{n}', name || 'você');
};

/** Humor do Tico agora. */
export function ticoMood(habits: Habit[], broken: boolean, now = new Date()): TicoMood {
  const s = dayStatus(habits, now);
  if (s === 'perfeito') return 'done';
  if (s === 'folga') return 'sleep';
  if (s === 'parcial') return now.getHours() >= 20 ? 'worried' : 'happy';
  if (broken) return 'sad';
  return now.getHours() >= 20 ? 'worried' : 'ok';
}

/* ----------------------------------- Selos ----------------------------------- */

export interface Badge {
  id: string;
  title: string;
  desc: string;
  got: boolean;
}

export function badgesFor(habits: Habit[]): Badge[] {
  const best = Math.max(bestOverall(habits), overallStreak(habits).streak);
  const checks = habits.reduce((n, h) => n + h.log.length, 0);
  let perfectWeek = false;
  for (let i = 0; i < 120 && !perfectWeek; i++) {
    const start = subDays(new Date(), i + 6);
    perfectWeek = Array.from({ length: 7 }, (_, j) => dayStatus(habits, addDays(start, j))).every((s) => s === 'perfeito' || s === 'folga') &&
      Array.from({ length: 7 }, (_, j) => dayStatus(habits, addDays(start, j))).some((s) => s === 'perfeito');
  }
  return [
    { id: 'primeiro', title: 'Primeiro passo', desc: 'Criou o primeiro hábito', got: habits.length > 0 },
    { id: 'check50', title: '50 checks', desc: 'Marcou 50 hábitos feitos', got: checks >= 50 },
    { id: 'semana', title: 'Semana perfeita', desc: '7 dias com tudo feito', got: perfectWeek },
    { id: 's7', title: '7 dias seguidos', desc: 'O Tico ganhou o cachecol', got: best >= 7 },
    { id: 's30', title: '30 dias seguidos', desc: 'O Tico ganhou a medalha', got: best >= 30 },
    { id: 's100', title: '100 dias seguidos', desc: 'Nasceu o Super Tico', got: best >= 100 },
  ];
}
