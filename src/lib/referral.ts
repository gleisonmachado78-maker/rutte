/**
 * Indicações: link de convite com o código de quem convidou (8 primeiros caracteres do id da conta).
 * Quem abre o link e cria a conta fica ligado a quem convidou (SQL em `supabase/indicacoes.sql`).
 */
import { supabase } from '@/lib/supabase';

const KEY = 'rutte:convite';
const SITE = 'https://rutte.vercel.app';

export const inviteCode = (userId: string) => userId.replace(/-/g, '').slice(0, 8).toLowerCase();
export const inviteLink = (userId: string) => `${SITE}/?convite=${inviteCode(userId)}`;
export const inviteMessage = (userId: string) =>
  `Estou usando a Rutte para organizar meus afazeres, agenda e metas. Crie sua conta pelo meu convite e nós dois ganhamos 1 mês de Pro: ${inviteLink(userId)}`;

/** Guarda o código do convite que veio no endereço (?convite=…), para usar depois do cadastro. */
export function captureInvite() {
  try {
    const raw = new URLSearchParams(window.location.search).get('convite') ?? new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('convite');
    const code = (raw ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (code.length >= 8) localStorage.setItem(KEY, code.slice(0, 8));
  } catch {
    /* sem armazenamento: segue sem convite */
  }
}

/** Código de convite pendente (para mostrar o aviso na apresentação). */
export function pendingInvite(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/** Depois de entrar: registra quem convidou (uma vez). Se o banco ainda não tiver a função, tenta de novo depois. */
export async function claimInvite(userId: string) {
  const code = pendingInvite();
  if (!code || !supabase) return;
  if (code === inviteCode(userId)) return localStorage.removeItem(KEY);
  const { error } = await supabase.rpc('rutte_register_referral', { p_code: code });
  if (!error) localStorage.removeItem(KEY);
}

/** Quantos amigos a pessoa trouxe (null = ainda não disponível). */
export async function myReferrals(): Promise<{ total: number; aprovados: number } | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('rutte_my_referrals');
  if (error || !data) return null;
  const row = Array.isArray(data) ? data[0] : data;
  return row ? { total: Number(row.total) || 0, aprovados: Number(row.aprovados) || 0 } : { total: 0, aprovados: 0 };
}
