import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import { ru } from "date-fns/locale";
import { AlertTriangle, CalendarIcon } from "lucide-react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { overlaps, validatePeriod, type Period } from "@/lib/metrics";

export type PeriodDraft = Omit<Period, "id">;

function DateField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button id={id} variant="outline" className={cn("w-full justify-start rounded-xl bg-card font-normal", !value && "text-muted-foreground")}>
            <CalendarIcon className="h-4 w-4" />
            {value ? format(parseISO(value), "d MMMM yyyy", { locale: ru }) : "Выберите дату"}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto rounded-2xl p-0" align="start">
          <Calendar
            mode="single"
            locale={ru}
            selected={value ? parseISO(value) : undefined}
            {...(value ? { defaultMonth: parseISO(value) } : {})}
            onSelect={(d) => { if (d) { onChange(format(d, "yyyy-MM-dd")); setOpen(false); } }}
            className="pointer-events-auto p-3"
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

const empty: PeriodDraft = { study_year: 0, name: "", start_date: "", end_date: "", people: 0, lessons: 10, visits: 0 };

export function PeriodDialog({
  open, onOpenChange, initial, others, onSave, saving,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initial: Period | null;
  others: Period[];
  onSave: (draft: PeriodDraft) => void;
  saving: boolean;
}) {
  const [d, setD] = useState<PeriodDraft>(empty);
  const [yearTouched, setYearTouched] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    if (open) {
      setD(initial ? { ...initial } : empty);
      setYearTouched(!!initial);
      setErrors([]);
    }
  }, [open, initial]);

  const set = <K extends keyof PeriodDraft>(k: K, v: PeriodDraft[K]) => setD((p) => ({ ...p, [k]: v }));

  const setStart = (v: string) => {
    setD((p) => {
      const y = Number(v.slice(0, 4));
      const next = { ...p, start_date: v };
      if (!yearTouched && y) next.study_year = y;
      return next;
    });
  };

  const clash = d.start_date && d.end_date
    ? others.filter((o) => o.id !== initial?.id && overlaps(o, d))
    : [];

  const submit = () => {
    const errs = validatePeriod({ ...d, study_year: d.study_year || null });
    setErrors(errs);
    if (errs.length === 0) onSave({ ...d, name: d.name.trim() });
  };

  const num = (k: "people" | "lessons" | "visits", label: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={k}>{label}</Label>
      <Input id={k} type="number" min={k === "lessons" ? 1 : 0} step={1} className="rounded-xl bg-card"
        value={Number.isNaN(d[k]) ? "" : d[k]}
        onChange={(e) => set(k, e.target.value === "" ? NaN : Number(e.target.value))} />
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass max-w-lg border-border">
        <DialogHeader>
          <DialogTitle className="text-xl">{initial ? "Редактировать период" : "Новый период обучения"}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="year">Год обучения</Label>
            <Input id="year" type="number" inputMode="numeric" min={2000} max={2100} step={1} placeholder="Например, 2025" className="rounded-xl bg-card"
              value={d.study_year || ""}
              onChange={(e) => { setYearTouched(true); set("study_year", e.target.value === "" ? 0 : Number(e.target.value)); }} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="name">Название периода</Label>
            <Input id="name" placeholder="Например, «Группа №1»" className="rounded-xl bg-card" value={d.name} onChange={(e) => set("name", e.target.value)} />
          </div>
          <DateField id="start" label="Дата начала (с)" value={d.start_date} onChange={setStart} />
          <DateField id="end" label="Дата окончания (по)" value={d.end_date} onChange={(v) => set("end_date", v)} />
          {num("people", "Количество человек")}
          {num("lessons", "Количество занятий")}
          {num("visits", "Количество посещений")}
        </div>
        {clash.length > 0 && (
          <div className="flex gap-2 rounded-xl border border-warning/60 bg-warning/15 p-3 text-sm">
            <AlertTriangle className="h-4 w-4 shrink-0 text-warning" />
            <span>Даты пересекаются с: {clash.map((c) => c.name || `${c.start_date} – ${c.end_date}`).join(", ")}. Сохранить всё равно можно.</span>
          </div>
        )}
        {errors.length > 0 && (
          <ul role="alert" className="space-y-1 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            {errors.map((e) => <li key={e}>{e}</li>)}
          </ul>
        )}
        <DialogFooter>
          <Button variant="outline" className="rounded-xl bg-card" onClick={() => onOpenChange(false)}>Отмена</Button>
          <Button className="btn-glow rounded-xl" disabled={saving} onClick={submit}>Сохранить</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
