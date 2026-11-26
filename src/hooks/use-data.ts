import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { toast } from 'sonner';
import { api } from '@/services/api';
import type { Rating, RelationshipStatus } from '@/services/seed';
import type { NoteBox, Notebook } from '@/types';
import { useUI } from '@/store/ui';
import { formatKg, newRecordsIn } from '@/lib/gym';
import { celebrate, markFresh } from '@/lib/fx';
import { useChat } from '@/store/chat';
import type { Category, Contact, Dream, Exercise, GymData, Project, Task, TaskInput, WorkoutDay } from '@/types';

export const qk = {
  tasks: ['tasks'] as const,
  categories: ['categories'] as const,
  projects: ['projects'] as const,
  contacts: ['contacts'] as const,
  wheel: ['wheel'] as const,
  gym: ['gym'] as const,
  user: ['user'] as const,
  focus: ['focus'] as const,
  shelf: ['shelf'] as const,
  gratitude: ['gratitude'] as const,
  ratings: ['ratings'] as const,
  relationship: ['relationship'] as const,
  notebooks: ['notebooks'] as const,
  notes: ['notes'] as const,
  links: ['links'] as const,
  dreams: ['dreams'] as const,
  finance: ['finance'] as const,
  sprints: ['sprints'] as const,
};

export const useTasks = () => useQuery({ queryKey: qk.tasks, queryFn: api.listTasks });
export const useCategories = () => useQuery({ queryKey: qk.categories, queryFn: api.listCategories });
export const useProjects = () => useQuery({ queryKey: qk.projects, queryFn: api.listProjects });
export const useContacts = () => useQuery({ queryKey: qk.contacts, queryFn: api.listContacts });

/** Mapas id → entidade para lookup rápido nos cards. */
export function useLookups() {
  const { data: categories = [] } = useCategories();
  const { data: projects = [] } = useProjects();
  const { data: contacts = [] } = useContacts();
  return {
    categories,
    projects,
    contacts,
    categoryById: new Map<string, Category>(categories.map((c) => [c.id, c])),
    projectById: new Map<string, Project>(projects.map((p) => [p.id, p])),
    contactById: new Map<string, Contact>(contacts.map((c) => [c.id, c])),
  };
}

const errorToast = (err: unknown) =>
  toast.error(err instanceof Error ? err.message : 'Algo deu errado');

export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: TaskInput) => api.createTask(input),
    onSuccess: (task) => {
      markFresh(task.id);
      qc.setQueryData<Task[]>(qk.tasks, (old = []) => [task, ...old]);
      toast.success('Afazer criado', {
        description: task.title,
        action: { label: 'Abrir', onClick: () => useUI.getState().openTask(task.id) },
      });
    },
    onError: errorToast,
  });
}

/** Atualização com otimismo: a UI muda na hora e reverte se a API falhar. */
export function useUpdateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<TaskInput>; silent?: boolean }) =>
      api.updateTask(id, patch),
    onMutate: async ({ id, patch }) => {
      await qc.cancelQueries({ queryKey: qk.tasks });
      const previous = qc.getQueryData<Task[]>(qk.tasks);
      qc.setQueryData<Task[]>(qk.tasks, (old = []) =>
        old.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      );
      return { previous };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(qk.tasks, ctx.previous);
      errorToast(err);
    },
    onSuccess: ({ task, spawned }, { patch, silent }) => {
      qc.setQueryData<Task[]>(qk.tasks, (old = []) => {
        const list = old.map((t) => (t.id === task.id ? task : t));
        return spawned ? [spawned, ...list] : list;
      });
      if (silent) return;
      if (patch.status === 'COMPLETED') {
        celebrate();
        toast.success('Afazer concluído 🎉', {
          description: spawned ? `Próxima ocorrência criada para ${spawned.dueDate.split('-').reverse().join('/')}` : task.title,
        });
      } else {
        toast.success('Alterações salvas');
      }
    },
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deleteTask(id),
    onSuccess: (task) => {
      qc.setQueryData<Task[]>(qk.tasks, (old = []) => old.filter((t) => t.id !== task.id));
      toast('Afazer excluído', {
        description: task.title,
        duration: 8000,
        action: {
          label: 'Desfazer',
          onClick: async () => {
            const restored = await api.restoreTask(task);
            qc.setQueryData<Task[]>(qk.tasks, (old = []) => [restored, ...old]);
            toast.success('Afazer restaurado');
          },
        },
      });
    },
    onError: errorToast,
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.createCategory,
    onSuccess: (c) => {
      qc.setQueryData<Category[]>(qk.categories, (old = []) => [...old, c]);
      toast.success('Categoria criada');
    },
    onError: errorToast,
  });
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.createProject,
    onSuccess: (p) => {
      qc.setQueryData<Project[]>(qk.projects, (old = []) => [...old, p]);
      toast.success('Projeto criado');
    },
    onError: errorToast,
  });
}

export function useCreateContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.createContact,
    onSuccess: (c) => {
      qc.setQueryData<Contact[]>(qk.contacts, (old = []) => [...old, c]);
      toast.success('Contato adicionado');
    },
    onError: errorToast,
  });
}

export function useResetData() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.resetDatabase,
    onSuccess: () => {
      qc.invalidateQueries();
      toast.success('Dados de exemplo restaurados');
    },
  });
}

export function useWipeData() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.wipeDatabase,
    onSuccess: () => {
      useChat.getState().clear();
      qc.invalidateQueries();
      toast.success('Seus dados foram apagados. Vamos começar do zero!');
    },
  });
}

/* ------------------------------ Escopo Pessoal/Empresa ------------------------------ */

/** Tarefas filtradas pelo escopo global escolhido (Todos / Pessoal / Empresa). */
export function useScopedTasks() {
  const scope = useUI((s) => s.scope);
  const query = useTasks();
  const data = useMemo(
    () => (scope === 'ALL' ? query.data : query.data?.filter((t) => t.scope === scope)),
    [query.data, scope],
  );
  return { ...query, data };
}

/* ---------------------------------- Roda da Vida ---------------------------------- */

export const useWheelAssessments = () =>
  useQuery({ queryKey: qk.wheel, queryFn: api.listWheelAssessments });

export function useSaveWheel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.saveWheelAssessment,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.wheel });
      toast.success('Roda da Vida salva', { description: 'A Rutte guardou sua avaliação de hoje.' });
    },
    onError: errorToast,
  });
}

export function useDeleteWheel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.deleteWheelAssessment,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.wheel });
      toast('Avaliação removida');
    },
    onError: errorToast,
  });
}

/* ------------------------------------ Academia ------------------------------------ */

export const useGym = () => useQuery({ queryKey: qk.gym, queryFn: api.getGym });

export function useSavePlanDay() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.savePlanDay,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gym });
      toast.success('Plano do dia salvo');
    },
    onError: errorToast,
  });
}

export function useAdoptExercise() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.adoptExercise,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.gym }),
    onError: errorToast,
  });
}

export function useCreateExercise() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.createExercise,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.gym }),
    onError: errorToast,
  });
}

/** Salva o treino e comemora novos PRs. */
export function useSaveSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (session: Parameters<typeof api.saveSession>[0]) => {
      const before = (qc.getQueryData<GymData>(qk.gym) ?? (await api.getGym())).sessions;
      const saved = await api.saveSession(session);
      return { saved, records: newRecordsIn(saved, before) };
    },
    onSuccess: ({ records }) => {
      qc.invalidateQueries({ queryKey: qk.gym });
      const gym = qc.getQueryData<GymData>(qk.gym);
      const name = (id: string) => gym?.exercises.find((e) => e.id === id)?.name ?? 'Exercício';
      if (records.length) {
        toast.success(`🏆 ${records.length === 1 ? 'Novo PR!' : `${records.length} novos PRs!`}`, {
          description: records.map((r) => `${name(r.exerciseId)}: ${formatKg(r.kg)} × ${r.reps}`).join(' · '),
          duration: 8000,
        });
      } else {
        toast.success('Treino salvo 💪', { description: 'A Rutte registrou seu treino de hoje.' });
      }
    },
    onError: errorToast,
  });
}

export function useDeleteSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.deleteSession,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gym });
      toast('Treino removido');
    },
    onError: errorToast,
  });
}

export function useSaveGymProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.saveGymProfile,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.gym }),
    onError: errorToast,
  });
}

export function useApplyGeneratedPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ plan, newExercises }: { plan: WorkoutDay[]; newExercises: Exercise[] }) =>
      api.applyGeneratedPlan(plan, newExercises),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gym });
      toast.success('Novo plano aplicado 🏋️', { description: 'Você pode ajustá-lo a qualquer momento em “Plano semanal”.' });
    },
    onError: errorToast,
  });
}

export function useSaveBody() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ silent: _silent, ...data }: Parameters<typeof api.saveBody>[0] & { silent?: boolean }) => api.saveBody(data),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: qk.gym });
      if (!vars.silent) toast.success('Medidas salvas', { description: 'A Rutte vai acompanhar sua evolução.' });
    },
    onError: errorToast,
  });
}

export function useDeleteBodyEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.deleteBodyEntry,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.gym }),
    onError: errorToast,
  });
}

export function useImportData() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.importData,
    onSuccess: ({ tasks, sessions }) => {
      qc.invalidateQueries();
      toast.success('Backup restaurado', { description: `${tasks} afazeres e ${sessions} treinos carregados.` });
    },
    onError: errorToast,
  });
}

/* --------------------------------- Personalização --------------------------------- */

export const useUser = () => useQuery({ queryKey: qk.user, queryFn: api.getUser });

export function useCompleteOnboarding() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.completeOnboarding,
    onSuccess: ({ created }, vars) => {
      qc.invalidateQueries();
      toast.success(`Tudo pronto, ${vars.profile.name.split(' ')[0]}!`, {
        description: created ? `A Rutte criou ${created} afazeres para os seus objetivos.` : 'Seu app foi ajustado aos seus objetivos.',
      });
    },
    onError: errorToast,
  });
}

/** Módulos ligados na personalização (sem perfil = tudo ligado). */
export function useModules() {
  const { data: user } = useUser();
  return user?.modules ?? { business: true, gym: true, life: true };
}

/* -------------------------------------- Foco -------------------------------------- */

export const useFocusSessions = () => useQuery({ queryKey: qk.focus, queryFn: api.listFocusSessions });

export function useSaveFocusSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.saveFocusSession,
    onSuccess: (s) => {
      celebrate({ count: 34, spread: 1.3 });
      qc.invalidateQueries({ queryKey: qk.focus });
      if (s.taskId) qc.invalidateQueries({ queryKey: qk.tasks });
    },
    onError: errorToast,
  });
}

export function useDeleteFocusSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.deleteFocusSession,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.focus }),
    onError: errorToast,
  });
}

/* ------------------------------------ Biblioteca ------------------------------------ */

export const useBookShelf = () => useQuery({ queryKey: qk.shelf, queryFn: api.getBookShelf });

export function useSetBookStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'quero' | 'lendo' | 'lido' | null }) => api.setBookStatus(id, status),
    onMutate: async ({ id, status }) => {
      await qc.cancelQueries({ queryKey: qk.shelf });
      const prev = qc.getQueryData<Record<string, string>>(qk.shelf);
      qc.setQueryData<Record<string, string>>(qk.shelf, (old = {}) => {
        const next = { ...old };
        if (status) next[id] = status;
        else delete next[id];
        return next;
      });
      return { prev };
    },
    onError: (err, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.shelf, ctx.prev);
      errorToast(err);
    },
  });
}

/* ------------------------------------- Gratidão ------------------------------------- */

export const useGratitude = () => useQuery({ queryKey: qk.gratitude, queryFn: api.listGratitude });

export function useSaveGratitude() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.saveGratitude,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gratitude });
      celebrate({ count: 22 });
      toast.success('Gratidão registrada 🙏', { description: 'A Rutte guardou o seu dia.' });
    },
    onError: errorToast,
  });
}

export function useDeleteGratitude() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.deleteGratitude,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.gratitude }),
    onError: errorToast,
  });
}

/* ---------------------------------- Sprints (teste) ---------------------------------- */

export const useSprints = () => useQuery({ queryKey: qk.sprints, queryFn: api.listSprints });

export function useStartSprint() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.startSprint,
    onSuccess: (s) => {
      qc.invalidateQueries({ queryKey: qk.sprints });
      toast.success(`Sprint ${s.number} começou`, { description: s.goal || undefined });
    },
    onError: errorToast,
  });
}

export function useUpdateSprint() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Parameters<typeof api.updateSprint>[1] }) => api.updateSprint(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.sprints }),
    onError: errorToast,
  });
}

export function useCloseSprint() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, retro }: { id: string; retro: Parameters<typeof api.closeSprint>[1] }) => api.closeSprint(id, retro),
    onSuccess: (s) => {
      qc.invalidateQueries({ queryKey: qk.sprints });
      qc.invalidateQueries({ queryKey: qk.tasks });
      celebrate({ count: 40 });
      toast.success(`Sprint ${s.number} encerrada`, { description: `${s.done ?? 0} de ${s.planned ?? 0} pontos entregues.` });
    },
    onError: errorToast,
  });
}

/* --------------------------------- Finanças e sonhos --------------------------------- */

export const useDreams = () => useQuery({ queryKey: qk.dreams, queryFn: api.listDreams });
export const useFinance = () => useQuery({ queryKey: qk.finance, queryFn: api.getFinance });

export function useSaveDream() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.saveDream,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.dreams }),
    onError: errorToast,
  });
}

export function useDeleteDream() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.deleteDream,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.dreams }),
    onError: errorToast,
  });
}

export function useDreamDeposit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.addDreamDeposit,
    onSuccess: (dream: Dream, vars) => {
      qc.invalidateQueries({ queryKey: qk.dreams });
      const saved = dream.deposits.reduce((s, x) => s + x.amount, 0);
      if (vars.amount > 0 && saved >= dream.target && saved - vars.amount < dream.target) {
        celebrate({ count: 60, spread: 90 });
        toast.success('Sonho realizado!', { description: `Você juntou tudo para “${dream.title}”.` });
      } else if (vars.amount > 0) {
        celebrate({ count: 18 });
        toast.success('Guardado', { description: `Mais um passo para “${dream.title}”.` });
      } else toast.success('Retirada registrada');
    },
    onError: errorToast,
  });
}

export function useRemoveDreamDeposit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.removeDreamDeposit,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.dreams }),
    onError: errorToast,
  });
}

export function useSaveFinance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.saveFinance,
    onSuccess: (data) => qc.setQueryData(qk.finance, data),
    onError: errorToast,
  });
}

/* ------------------------------------ Avaliações ------------------------------------ */

export const useRatings = () => useQuery({ queryKey: qk.ratings, queryFn: api.getRatings });

export function useSetRating() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ key, stars, note }: { key: string; stars: number; note?: string }) => api.setRating(key, stars, note),
    onMutate: async ({ key, stars, note }) => {
      await qc.cancelQueries({ queryKey: qk.ratings });
      const prev = qc.getQueryData<Record<string, Rating>>(qk.ratings);
      qc.setQueryData<Record<string, Rating>>(qk.ratings, (old = {}) => {
        const next = { ...old };
        if (stars > 0) next[key] = { stars, note: note?.trim() || undefined, at: new Date().toISOString() };
        else delete next[key];
        return next;
      });
      return { prev };
    },
    onError: (err, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.ratings, ctx.prev);
      errorToast(err);
    },
  });
}

/* --------------------------------- Situação amorosa --------------------------------- */

export const useRelationship = () => useQuery({ queryKey: qk.relationship, queryFn: api.getRelationship });

export function useSetRelationship() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (s: RelationshipStatus | null) => api.setRelationship(s),
    onMutate: (s) => qc.setQueryData(qk.relationship, s),
    onSettled: () => qc.invalidateQueries({ queryKey: qk.relationship }),
    onError: errorToast,
  });
}

/* -------------------------------------- Notas -------------------------------------- */

export const useNotebooks = () => useQuery({ queryKey: qk.notebooks, queryFn: api.listNotebooks });

/* ------------------------------------ Links ------------------------------------ */
export const useLinks = () => useQuery({ queryKey: qk.links, queryFn: api.listLinks });
export function useSaveLink() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.saveLink,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.links }),
    onError: errorToast,
  });
}
export function useDeleteLink() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.deleteLink,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.links }),
    onError: errorToast,
  });
}
export const useNotes = () => useQuery({ queryKey: qk.notes, queryFn: api.listNotes });

/** Atualização otimista de uma lista no cache (a tela muda na hora). */
function optimistic<T extends { id: string }>(qc: ReturnType<typeof useQueryClient>, key: readonly string[], change: (list: T[]) => T[]) {
  const prev = qc.getQueryData<T[]>(key);
  qc.setQueryData<T[]>(key, (old = []) => change(old));
  return prev;
}

export function useSaveNotebook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.saveNotebook,
    onMutate: (nb: Notebook) => ({ prev: optimistic<Notebook>(qc, qk.notebooks, (l) => (l.some((n) => n.id === nb.id) ? l.map((n) => (n.id === nb.id ? nb : n)) : [...l, nb])) }),
    onError: (err, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.notebooks, ctx.prev);
      errorToast(err);
    },
  });
}

export function useDeleteNotebook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.deleteNotebook,
    onMutate: (id: string) => {
      optimistic<Notebook>(qc, qk.notebooks, (l) => l.filter((n) => n.id !== id));
      optimistic<NoteBox>(qc, qk.notes, (l) => l.filter((n) => n.notebookId !== id));
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: qk.notebooks });
      qc.invalidateQueries({ queryKey: qk.notes });
    },
  });
}

export function useSaveNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.saveNote,
    onMutate: (note: NoteBox) => ({ prev: optimistic<NoteBox>(qc, qk.notes, (l) => (l.some((n) => n.id === note.id) ? l.map((n) => (n.id === note.id ? note : n)) : [...l, note])) }),
    onError: (err, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.notes, ctx.prev);
      errorToast(err);
    },
  });
}

export function useDeleteNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.deleteNote,
    onMutate: (id: string) => ({ prev: optimistic<NoteBox>(qc, qk.notes, (l) => l.filter((n) => n.id !== id)) }),
    onError: (err, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.notes, ctx.prev);
      errorToast(err);
    },
  });
}

export function useReorderNotes() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.reorderNotes,
    onMutate: (ids: string[]) => {
      const pos = new Map(ids.map((id, i) => [id, i]));
      optimistic<NoteBox>(qc, qk.notes, (l) => l.map((n) => (pos.has(n.id) ? { ...n, order: pos.get(n.id)! } : n)).sort((a, b) => a.order - b.order));
    },
  });
}

/* ------------------------------------- Tutorial ------------------------------------- */

export function useTutorialDone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.markTutorialDone,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.user }),
  });
}
