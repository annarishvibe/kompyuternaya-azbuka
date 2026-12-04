# «Компьютерная азбука» — учёт показателей мастер-класса

Веб-приложение для учёта обучающихся, занятий и посещений мастер-класса по компьютерной
грамотности «Компьютерная азбука».

## Возможности

- Добавление, редактирование и удаление периодов обучения (групп) с датами, количеством
  обучившихся, количеством занятий и посещений.
- Итоги по учебным годам и по кварталам; сводные итоги по всем периодам.
- Предупреждение о пересекающихся периодах.
- Экспорт итогов в CSV.

## Технологии

- React 19 + TanStack Start (file-based routing) + Vite
- TypeScript, Tailwind CSS v4, shadcn/ui (Radix), TanStack Query, react-hook-form + zod, date-fns, sonner
- Supabase (Postgres + Auth + RLS) — хранение данных и аутентификация
- Vitest + Testing Library

## Развёртывание

- Исходники: <https://github.com/annarishvibe/kompyuternaya-azbuka>
- Хостинг: <https://kompyuternaya-azbuka.vercel.app>

Приложение развёрнуто как PWA (service worker, manifest, иконки).

## Локальная разработка

```sh
npm i
npm run dev
```

## Структура

- `src/lib/metrics.ts` — доменная логика: суммы, кварталы, валидация, CSV.
- `src/routes/_authenticated` — защищённая часть (периоды обучения).
- `src/routes/auth` — вход / регистрация / сброс пароля.
- `supabase/migrations` / `drizzle/migrations` — схемы БД.

## Правила проекта

- Агрегаты не хранятся в БД — считаются на клиенте из сырых периодов.
- Периоды принадлежат пользователю (RLS по `user_id`).
- Стили glass/btn-glow — токены в `src/styles.css`.
