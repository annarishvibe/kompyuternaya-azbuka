import { format, parseISO } from "date-fns";
import { CalendarRange, ChevronDown, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassIcon } from "@/components/GlassIcon";
import { cn } from "@/lib/utils";
import { sortByStart, sumTotals, type Period } from "@/lib/metrics";

const fmt = (d: string) => format(parseISO(d), "dd.MM.yyyy");

function plural(n: number, one: string, few: string, many: string): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
  return many;
}

const th = "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground";
const td = "px-4 py-3";

export function YearDataPanel({
  year,
  periods,
  open,
  onToggle,
  onEdit,
  onDelete,
  overlapIds,
}: {
  year: number;
  periods: Period[];
  open: boolean;
  onToggle: () => void;
  onEdit: (p: Period) => void;
  onDelete: (p: Period) => void;
  overlapIds: Set<string>;
}) {
  const rows = sortByStart(periods);
  const total = sumTotals(rows);

  return (
    <div id={`year-${year}`} className="overflow-hidden rounded-2xl border border-border bg-card/60">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={`year-data-${year}`}
        className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/40 sm:px-5"
      >
        <span className="flex min-w-0 items-center gap-3">
          <GlassIcon icon={CalendarRange} className="h-10 w-10" />
          <span className="min-w-0">
            <span className="block text-lg font-bold leading-tight">{year} учебный год</span>
            <span className="block truncate text-sm text-muted-foreground">
              {rows.length} {plural(rows.length, "период", "периода", "периодов")}
            </span>
          </span>
        </span>
        <span className="inline-flex items-center gap-2 whitespace-nowrap text-sm font-semibold text-primary">
          {open ? "Скрыть данные" : "Показать данные"}
          <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", open && "rotate-180")} />
        </span>
      </button>

      {open && (
        <div id={`year-data-${year}`} className="border-t border-border p-3 sm:p-4">
          <div className="overflow-x-auto rounded-xl border border-border bg-card/60">
            <table className="w-full min-w-[680px] text-sm">
              <thead className="bg-secondary/60">
                <tr>
                  <th className={th}>Название</th>
                  <th className={th}>Дата начала</th>
                  <th className={th}>Дата окончания</th>
                  <th className={`${th} text-right`}>Человек</th>
                  <th className={`${th} text-right`}>Занятий</th>
                  <th className={`${th} text-right`}>Посещений</th>
                  <th className={`${th} text-right`}>Действия</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id} className="border-t border-border transition-colors hover:bg-accent/40">
                    <td className={td}>
                      {p.name || <span className="text-muted-foreground">—</span>}
                      {overlapIds.has(p.id) && (
                        <span className="ml-2 rounded-full bg-warning/25 px-2 py-0.5 text-xs font-medium">пересечение дат</span>
                      )}
                    </td>
                    <td className={td}>{fmt(p.start_date)}</td>
                    <td className={td}>{fmt(p.end_date)}</td>
                    <td className={`${td} text-right tabular-nums`}>{p.people}</td>
                    <td className={`${td} text-right tabular-nums`}>{p.lessons}</td>
                    <td className={`${td} text-right tabular-nums`}>{p.visits}</td>
                    <td className={`${td} text-right`}>
                      <div className="inline-flex gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="rounded-xl hover:bg-accent"
                          aria-label="Редактировать"
                          onClick={() => onEdit(p)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="rounded-xl text-destructive hover:bg-destructive/10"
                          aria-label="Удалить"
                          onClick={() => onDelete(p)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-primary/30 bg-secondary/70 font-bold">
                  <td className={td} colSpan={3}>
                    Итого за {year} год
                  </td>
                  <td className={`${td} text-right tabular-nums`}>{total.people}</td>
                  <td className={`${td} text-right tabular-nums`}>{total.lessons}</td>
                  <td className={`${td} text-right tabular-nums`}>{total.visits}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
