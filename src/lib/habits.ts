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
