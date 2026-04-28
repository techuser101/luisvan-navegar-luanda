import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { LockKeyhole, Mail, Phone, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatarTelefoneAngola } from "@/lib/luisvan";

export const Route = createFileRoute("/criar-conta")({
  head: () => ({ meta: [{ title: "Criar Conta — LUISVAN" }, { name: "description", content: "Cria a tua conta LUISVAN." }] }),
  component: CriarConta,
});

function CriarConta() {
  const navegar = useNavigate();
  const [nome, definirNome] = useState("");
  const [email, definirEmail] = useState("");
  const [telefone, definirTelefone] = useState("+244 ");
  const [palavraPasse, definirPalavraPasse] = useState("");
  const [confirmar, definirConfirmar] = useState("");
  const [carregando, definirCarregando] = useState(false);

  const submeter = async (evento: FormEvent) => {
    evento.preventDefault();
    if (!telefone.trim().startsWith("+244")) { toast.error("Usa um telefone angolano com +244."); return; }
    if (palavraPasse !== confirmar) { toast.error("As palavras-passe não coincidem."); return; }
    definirCarregando(true);
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password: palavraPasse,
      options: { emailRedirectTo: window.location.origin, data: { nome: nome.trim(), telefone: telefone.trim() } },
    });
    definirCarregando(false);
    if (error) { toast.error("Erro ao criar conta. Tenta novamente."); return; }
    toast.success(`Bem-vindo à LUISVAN, ${nome.trim()}!`);
    navegar({ to: "/mapa" });
  };

  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 py-8">
      <form onSubmit={submeter} className="cartao-app w-full max-w-md overflow-hidden">
        <div className="bg-primary px-6 py-7 text-center text-primary-foreground"><div className="text-3xl font-extrabold">LUISVAN</div><p className="mt-2 text-sm opacity-90">Ajuda Luanda a mover melhor</p></div>
        <div className="space-y-4 p-6">
          <h1>Criar Conta</h1>
          <label className="block space-y-1"><span>Nome</span><span className="relative block"><User className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input className="campo-app pl-10" value={nome} onChange={(e) => definirNome(e.target.value)} required maxLength={80} /></span></label>
          <label className="block space-y-1"><span>Email</span><span className="relative block"><Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input className="campo-app pl-10" type="email" value={email} onChange={(e) => definirEmail(e.target.value)} required /></span></label>
          <label className="block space-y-1"><span>Telefone (+244)</span><span className="relative block"><Phone className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input className="campo-app pl-10" value={telefone} onChange={(e) => definirTelefone(formatarTelefoneAngola(e.target.value))} required /></span></label>
          <label className="block space-y-1"><span>Palavra-passe</span><span className="relative block"><LockKeyhole className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input className="campo-app pl-10" type="password" value={palavraPasse} onChange={(e) => definirPalavraPasse(e.target.value)} required minLength={6} /></span></label>
          <label className="block space-y-1"><span>Confirmar palavra-passe</span><input className="campo-app" type="password" value={confirmar} onChange={(e) => definirConfirmar(e.target.value)} required /></label>
          <Button type="submit" variant="luisvan" className="w-full" disabled={carregando}>{carregando ? "A criar..." : "Criar Conta"}</Button>
          <p className="text-center text-sm text-muted-foreground"><Link to="/entrar" className="font-semibold text-primary">Já tens conta? Entrar</Link></p>
        </div>
      </form>
    </main>
  );
}
