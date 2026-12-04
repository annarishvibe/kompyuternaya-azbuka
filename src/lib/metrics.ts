export interface Period {
  id: string;
  study_year: number;
  name: string;
  start_date: string; // YYYY-MM-DD
  end_date: string;
  people: number;
  lessons: number;
  visits: number;
}

export interface Totals {
  people: number;
  lessons: number;
  visits: number;
}

export const STUDY_YEARS = [2024, 2025, 2026, 2027];

export const QUARTERS = [
  { label: "I квартал", range: "янв–март" },
  { label: "II квартал", range: "апр–июнь" },
  { label: "III квартал", range: "июль–сент" },
  { label: "IV квартал", range: "окт–дек" },
];

export function sumTotals(list: Period[]): Totals {
  return list.reduce(
    (acc, p) => ({
      people: acc.people + p.people,
      lessons: acc.lessons + p.lessons,
      visits: acc.visits + p.visits,
    }),
    { people: 0, lessons: 0, visits: 0 },
  );
}

/** 0..3 by start date month. */
export function quarterOf(startDate: string): number {
  const month = Number(startDate.slice(5, 7));
  return Math.floor((month - 1) / 3);
}

export function quarterTotals(list: Period[], year: number): Totals[] {
  const ofYear = list.filter((p) => p.study_year === year);
  return [0, 1, 2, 3].map((q) => sumTotals(ofYear.filter((p) => quarterOf(p.start_date) === q)));
}

export function yearsOf(list: Period[]): number[] {
  return [...new Set(list.map((p) => p.study_year))].sort((a, b) => a - b);
}

export function sortByStart(list: Period[]): Period[] {
  return [...list].sort((a, b) => a.start_date.localeCompare(b.start_date));
}

export function overlaps(
  a: { start_date: string; end_date: string },
  b: { start_date: string; end_date: string },
): boolean {
  return a.start_date <= b.end_date && b.start_date <= a.end_date;
}

export interface PeriodInput {
  study_year: number | null;
  start_date: string;
  end_date: string;
  people: number;
  lessons: number;
  visits: number;
}

export function validatePeriod(v: PeriodInput): string[] {
  const errors: string[] = [];
  if (!v.study_year) errors.push("Введите год обучения.");
  else if (!Number.isInteger(v.study_year) || v.study_year < 2000 || v.study_year > 2100)
    errors.push("Год обучения: четырёхзначное число от 2000 до 2100.");
  if (!v.start_date) errors.push("Укажите дату начала.");
  if (!v.end_date) errors.push("Укажите дату окончания.");
  if (v.start_date && v.end_date && v.end_date < v.start_date)
    errors.push("Дата окончания не может быть раньше даты начала.");
  for (const [k, label] of [
    ["people", "Количество человек"],
    ["lessons", "Количество занятий"],
    ["visits", "Количество посещений"],
  ] as const) {
    if (!Number.isFinite(v[k]) || v[k] < 0 || !Number.isInteger(v[k]))
      errors.push(`${label}: целое неотрицательное число.`);
  }
  if (v.lessons <= 0) errors.push("Количество занятий должно быть больше 0.");
  return errors;
}

function csvRow(cells: (string | number)[]): string {
  return cells.map((c) => `"${String(c).replace(/"g, '""')}"`).join(";");
}

export function buildCsv(list: Period[]): string {
  const lines: string[] = [];
  lines.push(csvRow(["Итоги по годам"]));
  lines.push(csvRow(["Год обучения", "Обучившихся", "Занятий", "Посещений"]));
  for (const y of yearsOf(list)) {
    const t = sumTotals(list.filter((p) => p.study_year === y));
    lines.push(csvRow([y, t.people, t.lessons, t.visits]));
  }
  for (const y of yearsOf(list)) {
    lines.push("");
    lines.push(csvRow([`Итоги по кварталам, ${y`]));
    lines.push(csvRow(["Квартал", "Период", "Обучившихся", "Занятий", "Посещений"]));
    quarterTotals(list, y).forEach((t, i) =>
      lines.push(csvRow([QUARTERS[i]?.label ?? "", QUARTERS[i]?.range ?? "", t.people, t.lessons, t.visits])),
    );
    const t = sumTotals(list.filter((p) => p.study_year === y));
    lines.push(csvRow(["Итого за год", "", t.people, t.lessons, t.visits]));
  }
  lines.push("");
  lines.push(csvRow(["Периоды обучения"]));
  lines.push(csvRow(["Год", "Название", "Дата начала", "Дата окончания", "Человек", "Занятий", "Посещений"]));
  for (const p of sortByStart(list))
    lines.push(csvRow([p.study_year, p.name, p.start_date, p.end_date, p.people, p.lessons, p.visits]));
  return "\uFEFF" + lines.join("\r\n");
}