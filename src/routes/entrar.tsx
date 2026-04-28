import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Mail, LockKeyhole } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/entrar")({
  head: () => ({ meta: [{ title: "Entrar — LUISVAN" }, { name: "description", content: "Entra na tua conta LUISVAN." }] }),
  component: Entrar,
});

function Entrar() {
  const navegar = useNavigate();
  const [email, definirEmail] = useState("");
  const [palavraPasse, definirPalavraPasse] = useState("");
  const [carregando, definirCarregando] = useState(false);

  const submeter = async (evento: FormEvent) => {
    evento.preventDefault();
    definirCarregando(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: palavraPasse });
    definirCarregando(false);
    if (error) {
      toast.error("Dados inválidos. Tenta novamente.");
      return;
    }
    toast.success("Sessão iniciada com sucesso.");
    navegar({ to: "/mapa" });
  };

  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 py-8">
      <form onSubmit={submeter} className="cartao-app w-full max-w-md overflow-hidden">
        <div className="bg-primary px-6 py-7 text-center text-primary-foreground">
          <div className="text-3xl font-extrabold">LUISVAN</div>
          <p className="mt-2 text-sm opacity-90">Trânsito comunitário em Luanda</p>
        </div>
        <div className="space-y-4 p-6">
          <h1>Entrar</h1>
          <label className="block space-y-1"><span>Email</span><span className="relative block"><Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input className="campo-app pl-10" type="email" value={email} onChange={(e) => definirEmail(e.target.value)} required /></span></label>
          <label className="block space-y-1"><span>Palavra-passe</span><span className="relative block"><LockKeyhole className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input className="campo-app pl-10" type="password" value={palavraPasse} onChange={(e) => definirPalavraPasse(e.target.value)} required /></span></label>
          <Button type="submit" variant="primario" className="w-full" disabled={carregando}>{carregando ? "A entrar..." : "Entrar"}</Button>
          <div className="flex flex-col gap-2 text-center text-sm text-muted-foreground">
            <Link to="/criar-conta" className="font-semibold text-primary">Ainda não tens conta? Criar Conta</Link>
            <button type="button" className="text-muted-foreground hover:text-primary" onClick={() => toast.info("Recuperação de palavra-passe será adicionada em breve.")}>Esqueci a palavra-passe</button>
          </div>
        </div>
      </form>
    </main>
  );
}
