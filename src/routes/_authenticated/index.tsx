import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import { CalendarRange, Download, LogOut, Monitor, Plus } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { GlassIcon } from "@/components/GlassIcon";
import { PeriodDialog, type PeriodDraft } from "@/components/PeriodDialog";
import { YearDataPanel } from "@/components/YearDataPanel";
import { buildCsv, overlaps, sortByStart, sumTotals, yearsOf, type Period } from "@/lib/metrics";

export const Route = createFileRoute("/_authenticated/")({
  head: () => ({
    meta: [
      { title: "Компьютерная азбука — учёт показателей" },
      { name: "description", content: "Учёт обучающихся, занятий и посещений мастер-класса по годам обучения." },
      { property: "og:title", content: "Компьютерная азбука — учёт показателей" },
      { property: "og:description", content: "Учёт обучающихся, занятий и посещений мастер-класса по годам обучения." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const KEY = ["periods"];
const fmt = (d: string) => format(parseISO(d), "dd.MM.yyyy");

function Index() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };
  const { data: periods = [], isLoading } = useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const { data, error } = await supabase.from("training_periods").select("*").order("start_date");
      if (error) throw error;
      return data as Period[];
    },
  });

  const [dialog, setDialog] = useState<{ open: boolean; edit: Period | null }>({ open: false, edit: null });
  const [toDelete, setToDelete] = useState<Period | null>(null);
  const [openYears, setOpenYears] = useState<number[]>([]);

  const save = useMutation({
    mutationFn: async ({ id, draft }: { id?: string; draft: PeriodDraft }) => {
      const { error } = id
        ? await supabase.from("training_periods").update(draft).eq("id", id)
        : await supabase.from("training_periods").insert(draft);
      if (error) throw error;
    },
    onSuccess: async (_d, v) => {
      await qc.invalidateQueries({ queryKey: KEY });
      setDialog({ open: false, edit: null });
      setOpenYears((prev) => (prev.includes(v.draft.study_year) ? prev : [...prev, v.draft.study_year]));
      toast.success(v.id ? "Период обновлён" : "Период добавлен");
    },
    onError: () => toast.error("Не удалось сохранить. Попробуйте ещё раз."),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("training_periods").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: KEY }); toast.success("Период удалён"); },
    onError: () => toast.error("Не удалось удалить."),
  });

  const sorted = useMemo(() => sortByStart(periods), [periods]);
  const total = useMemo(() => sumTotals(periods), [periods]);
  const years = useMemo(() => yearsOf(periods), [periods]);
  const byYear = useMemo(() => {
    const m = new Map<number, Period[]>();
    for (const p of sorted) {
      const arr = m.get(p.study_year) ?? [];
      arr.push(p);
      m.set(p.study_year, arr);
    }
    return m;
  }, [sorted]);

  const toggleYear = (y: number) =>
    setOpenYears((prev) => (prev.includes(y) ? prev.filter((x) => x !== y) : [...prev, y]));
  const openAllYears = () => setOpenYears([...years]);
  const closeAllYears = () => setOpenYears([]);
  const overlapIds = useMemo(() => {
    const s = new Set<string>();
    for (const a of periods) for (const b of periods) if (a.id !== b.id && overlaps(a, b)) s.add(a.id);
    return s;
  }, [periods]);

  const exportCsv = () => {
    const blob = new Blob([buildCsv(periods)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "itogi-kompyuternaya-azbuka.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:py-12">
      <header className="animate-rise flex items-center gap-4">
        <GlassIcon icon={Monitor} className="h-14 w-14 rounded-2xl" />
        <div className="min-w-0">
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">Мастер-класс</p>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">«Компьютерная азбука»</h1>
        </div>
        <Button variant="outline" className="ml-auto shrink-0 rounded-xl bg-card" onClick={signOut}>
          <LogOut className="h-4 w-4" /> Выйти
        </Button>
      </header>

      {/* Periods */}
      <section className="glass animate-rise p-5 sm:p-7" style={{ animationDelay: "80ms" }}>
        <div className="mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <GlassIcon icon={CalendarRange} />
            <h2 className="truncate text-xl font-bold">Периоды обучения</h2>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button className="btn-glow rounded-xl" onClick={() => setDialog({ open: true, edit: null })}>
              <Plus className="h-4 w-4" /> Добавить период обучения
            </Button>
            <Button variant="outline" className="rounded-xl bg-card" onClick={exportCsv} disabled={periods.length === 0}>
              <Download className="h-4 w-4" /> Экспорт
            </Button>
          </div>
        </div>
        {isLoading && <p className="p-6 text-center text-muted-foreground">Загрузка…</p>}
        {!isLoading && years.length === 0 && (
          <p className="p-8 text-center text-muted-foreground">Пока нет периодов. Нажмите «Добавить период обучения».</p>
        )}

        {years.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">Данные по каждому году скрыты — нажмите на год, чтобы открыть.</p>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="rounded-xl bg-card" onClick={openAllYears} disabled={openYears.length === years.length}>
                Развернуть все
              </Button>
              <Button size="sm" variant="outline" className="rounded-xl bg-card" onClick={closeAllYears} disabled={openYears.length === 0}>
                Свернуть все
              </Button>
            </div>
          </div>
        )}

        <div className="space-y-3">
          {years.map((y) => (
            <YearDataPanel
              key={y}
              year={y}
              periods={byYear.get(y) ?? []}
              open={openYears.includes(y)}
              onToggle={() => toggleYear(y)}
              onEdit={(p) => setDialog({ open: true, edit: p })}
              onDelete={(p) => setToDelete(p)}
              overlapIds={overlapIds}
            />
          ))}
        </div>

        {years.length > 0 && (
          <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-secondary/70 px-4 py-3">
            <span className="font-bold">Итого по всем периодам</span>
            <span className="flex flex-wrap items-center justify-end gap-x-6 gap-y-1 text-sm">
              <span className="tabular-nums">
                <span className="text-muted-foreground">Обучившихся:</span> <b data-testid="total-people">{total.people}</b>
              </span>
              <span className="tabular-nums">
                <span className="text-muted-foreground">Занятий:</span> <b>{total.lessons}</b>
              </span>
              <span className="tabular-nums">
                <span className="text-muted-foreground">Посещений:</span> <b>{total.visits}</b>
              </span>
            </span>
          </div>
        )}
      </section>

      <PeriodDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
        initial={dialog.edit}
        others={periods}
        saving={save.isPending}
        onSave={(draft) => save.mutate(dialog.edit ? { id: dialog.edit.id, draft } : { draft })}
      />

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent className="glass border-border">
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить период?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete && `${toDelete.name || "Без названия"}`${fmt(toDelete.start_date)} – ${fmt(toDelete.end_date)}. Это действие нельзя отменить.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Отмена</AlertDialogCancel>
            <AlertDialogAction className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => { if (toDelete) del.mutate(toDelete.id); setToDelete(null); }}>Удалить</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
