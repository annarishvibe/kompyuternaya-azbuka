import { useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { GlassIcon } from "@/components/GlassIcon";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "Новый пароль — Компьютерная азбука" }, { name: "description", content: "Задайте новый пароль для входа." }] }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password !== confirm) { toast.error("Пароли не совпадают."); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) { toast.error("Не удалось сменить пароль. Откройте ссылку из письма ещё раз."); return; }
    toast.success("Пароль изменён.");
    navigate({ to: "/", replace: true });
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <form className="glass animate-rise w-full max-w-md space-y-5 p-7">
        <div className="flex items-center gap-3">
          <GlassIcon icon={KeyRound} className="h-12 w-12 rounded-2xl" />
          <h1 className="text-2xl font-extrabold">Новый пароль</h1>
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Новый пароль</Label>
          <PasswordInput id="password" required minLength={6} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm">Повторите пароль</Label>
          <PasswordInput id="confirm" required minLength={6} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </div>
        <Button type="submit" className="btn-glow w-full rounded-xl" disabled={busy}>Сохранить пароль</Button>
      </form>
    </main>
  );
}
