import { useEffect } from 'react';
import { useHabits } from '@/hooks/use-data';
import { fireAlert, getAlertSettings } from '@/lib/alerts';
import { dueOn, iso, overallStreak } from '@/lib/habits';

const KEY = 'rutte:tico-reminder';

/**
 * Lembrete das 20h do Tico: se ainda faltam hábitos de hoje, avisa uma vez por dia
 * (com os alertas ligados em Configurações → Alertas). Funciona com a Rutte aberta.
 */
export function useTicoReminder() {
  const { data: habits = [] } = useHabits();
  useEffect(() => {
    const check = () => {
      const now = new Date();
      if (now.getHours() < 20 || now.getHours() >= 23) return;
      if (!getAlertSettings().enabled) return;
      const today = iso(now);
      try {
        if (localStorage.getItem(KEY) === today) return;
      } catch {
        return;
      }
      const active = habits.filter((h) => !h.archived);
      const due = active.filter((h) => dueOn(h, now));
      const missing = due.filter((h) => !h.log.includes(today)).length;
      if (!due.length || !missing) return;
      const { streak } = overallStreak(active, now);
      try {
        localStorage.setItem(KEY, today);
      } catch {
        /* ignora */
      }
      void fireAlert(
        'O Tico está te esperando',
        streak > 0
          ? `Faltam ${missing} ${missing === 1 ? 'hábito' : 'hábitos'} hoje. Não deixa a sequência de ${streak} ${streak === 1 ? 'dia' : 'dias'} cair!`
          : `Faltam ${missing} ${missing === 1 ? 'hábito' : 'hábitos'} hoje. Bora começar a sequência?`,
        { tag: 'tico-20h', url: './#/habits' },
      );
    };
    check();
    const h = window.setInterval(check, 60_000);
    return () => window.clearInterval(h);
  }, [habits]);
}
