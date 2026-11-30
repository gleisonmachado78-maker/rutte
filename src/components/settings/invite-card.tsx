import { useQuery } from '@tanstack/react-query';
import { Copy, Gift, MessageCircle, Users } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/components/auth/auth-gate';
import { Button } from '@/components/ui/button';
import { inviteLink, inviteMessage, myReferrals } from '@/lib/referral';

/** "Convide e ganhe": link de convite, WhatsApp e quantos amigos já entraram. */
export function InviteCard() {
  const { userId } = useAuth();
  const { data: refs } = useQuery({ queryKey: ['referrals', userId], queryFn: myReferrals, enabled: !!userId, staleTime: 60_000 });
  const ref = useRef<HTMLElement>(null);
  // veio pelo menu "Convidar amigos": rola até aqui
  useEffect(() => {
    if (window.location.href.includes('convidar')) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);
  if (!userId) return null;
  const link = inviteLink(userId);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Link copiado', { description: 'Cole numa conversa para convidar.' });
    } catch {
      toast.error('Não foi possível copiar', { description: link });
    }
  };

  return (
    <section ref={ref} id="convidar" aria-labelledby="invite-title" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary dark:text-neon">
          <Gift className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 id="invite-title" className="text-lg font-bold">
            Convide amigos e ganhe Pro
          </h2>
          <p className="mt-0.5 text-sm text-foreground/65">Para cada amigo que criar a conta pelo seu link, vocês dois ganham 1 mês do plano Pro quando os planos pagos começarem.</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <code className="min-w-0 flex-1 basis-56 truncate rounded-xl bg-muted/70 px-3 py-2.5 text-sm" title={link}>
          {link}
        </code>
        <Button variant="outline" onClick={copy}>
          <Copy /> Copiar
        </Button>
        <Button asChild>
          <a href={`https://wa.me/?text=${encodeURIComponent(inviteMessage(userId))}`} target="_blank" rel="noreferrer">
            <MessageCircle /> WhatsApp
          </a>
        </Button>
      </div>

      {refs && (
        <div className="mt-4 grid grid-cols-2 gap-2 text-center">
          <div className="rounded-xl bg-muted/60 p-3">
            <Users className="mx-auto size-4 text-foreground/50" aria-hidden />
            <p className="mt-1 text-xl font-bold tabular-nums">{refs.total}</p>
            <p className="text-xs text-foreground/60">{refs.total === 1 ? 'amigo entrou' : 'amigos entraram'}</p>
          </div>
          <div className="rounded-xl bg-primary/10 p-3">
            <Gift className="mx-auto size-4 text-primary dark:text-neon" aria-hidden />
            <p className="mt-1 text-xl font-bold tabular-nums text-primary dark:text-neon">{refs.aprovados}</p>
            <p className="text-xs text-foreground/60">{refs.aprovados === 1 ? 'mês de Pro garantido' : 'meses de Pro garantidos'}</p>
          </div>
        </div>
      )}
      {refs && refs.total > refs.aprovados && <p className="mt-2 text-xs text-foreground/50">Contas novas contam depois de aprovadas.</p>}
    </section>
  );
}
