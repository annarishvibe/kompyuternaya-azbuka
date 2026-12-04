import { useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Monitor } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { GlassIcon } from "@/components/GlassIcon";

// Письма открываются вне редактора Lovable, поэтому ссылки ведут на опубликованный сайт.
const APP_URL = "https://gramotnost-period-compass.lovable.app";
const linkOrigin = () => (/lovable\.app$|lovableproject\.com$/.test(window.location.hostname) ? APP_URL : window.location.origin);

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Вход — Компьютерная азбука" }, { name: "description", content: "Вход в учёт показателей мастер-класса." }] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const resetPassword = async () => {
    if (!email) { toast.error("Введите почту, чтобы сбросить пароль."); return; }
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${linkOrigin()}/reset-password` });
    setBusy(false);
    if (error) toast.error("Не удалось отправить письмо. Попробуйте ещё раз.");
    else setResetSent(true);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/", replace: true });
      } else {
        const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: linkOrigin() } });
        if (error) throw error;
        setSent(true);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      toast.error(
        /invalid login/i.test(msg) ? "Неверная почта или пароль."
        : /not confirmed/i.test(msg) ? "Почта ещё не подтверждена — откройте письмо."
        : /already registered/i.test(msg) ? "Такая почта уже зарегистрирована."
        : /password/i.test(msg) ? "Пароль слишком простой: не менее 6 символов."
        : "Не удалось выполнить. Попробуйте ещё раз.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="glass animate-rise w-full max-w-md space-y-6 p-7">
        <div className="flex items-center gap-3">
          <GlassIcon icon={Monitor} className="h-12 w-12 rounded-2xl" />
          <div className="min-w-0">
            <p className="text-sm font-semibold uppercase tracking-widest text-primary">Мастер-класс</p>
            <h1 className="text-2xl font-extrabold">«Компьютерная азбука»</h1>
          </div>
        </div>
        {resetSent ? (
          <p className="text-center">Мы отправили письмо на <b>{email}</b>. Откройте его и нажмите ссылку, чтобы задать новый пароль.</p>
        ) : sent ? (
          <p className="text-center">Мы отправили письмо на <b>{email}</b>. Откройте его и нажмите ссылку, чтобы подтвердить почту, затем войдите.</p>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <h2 className="text-lg font-bold">{mode === "in" ? "Вход" : "Регистрация"}</h2>
            <div className="space-y-2">
              <Label htmlFor="email">Почта</Label>
              <Input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Пароль</Label>
              <PasswordInput id="password" required minLength={6} autoComplete={mode === "in" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <Button type="submit" className="btn-glow w-full rounded-xl" disabled={busy}>
              {mode === "in" ? "Войти" : "Зарегистрироваться"}
            </Button>
            {mode === "in" && (
              <button type="button" className="w-full text-sm text-primary hover:underline disabled={busy} onClick={resetPassword}>
                Сбросить пароль
              </button>
            )}
          </form>
        )}
        <button type="button" className="w-full text-sm text-primary hover:underline" onClick={() => { setMode(mode === "in" ? "up" : "in"); setSent(false); setResetSent(false); }}>
          {mode === "in" ? "Нет учётной записи? Зарегистрироваться" : "Уже есть учётная запись? Войти"}
        </button>
      </div>
    </main>
  );
}
