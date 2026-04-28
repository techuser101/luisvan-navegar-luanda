import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CircleUser, Save, Star, Vote, CalendarDays, CheckCircle2, Siren, LogOut } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { BadgeNivel } from "@/components/BadgeNivel";
import { RotaProtegida } from "@/components/RotaProtegida";
import { Button } from "@/components/ui/button";
import { usarAutenticacao } from "@/contexts/ContextoAutenticacao";
import { supabase } from "@/integrations/supabase/client";
import { calcularNivel, formatarTelefoneAngola, tempoRelativo, type HistoricoPontos, type Incidente } from "@/lib/luisvan";

export const Route = createFileRoute("/perfil")({
  head: () => ({ meta: [{ title: "Perfil — LUISVAN" }, { name: "description", content: "Perfil, pontos e histórico do utilizador LUISVAN." }] }),
  component: PerfilProtegido,
});

function PerfilProtegido() { return <RotaProtegida><PerfilUtilizador /></RotaProtegida>; }

function PerfilUtilizador() {
  const navegar = useNavigate();
  const { utilizador, perfil, recarregarPerfil, sair } = usarAutenticacao();
  const [nome, definirNome] = useState("");
  const [telefone, definirTelefone] = useState("");
  const [historico, definirHistorico] = useState<HistoricoPontos[]>([]);
  const [incidentes, definirIncidentes] = useState<Incidente[]>([]);
  const [votosDados, definirVotosDados] = useState(0);

  useEffect(() => { definirNome(perfil?.nome ?? ""); definirTelefone(perfil?.telefone ?? "+244 "); }, [perfil]);
  useEffect(() => {
    if (!utilizador) return;
    supabase.from("historico_pontos").select("*").eq("utilizador_id", utilizador.id).order("criado_em", { ascending: false }).then(({ data }) => definirHistorico(data ?? []));
    supabase.from("incidentes").select("*").eq("utilizador_id", utilizador.id).then(({ data }) => definirIncidentes(data ?? []));
    supabase.from("votos_incidentes").select("id", { count: "exact", head: true }).eq("utilizador_id", utilizador.id).then(({ count }) => definirVotosDados(count ?? 0));
  }, [utilizador]);

  const confirmacoesRecebidas = useMemo(() => incidentes.reduce((total, incidente) => total + incidente.confirmacoes, 0), [incidentes]);
  const diasActivo = useMemo(() => {
    if (!perfil?.criado_em) return 0;
    return Math.max(1, Math.ceil((Date.now() - new Date(perfil.criado_em).getTime()) / 86400000));
  }, [perfil]);

  const guardar = async (evento: FormEvent) => {
    evento.preventDefault();
    if (!utilizador) return;
    const { error } = await supabase.from("perfis").update({ nome: nome.trim(), telefone: telefone.trim() }).eq("id", utilizador.id);
    if (error) { toast.error("Erro ao guardar. Tenta novamente."); return; }
    await recarregarPerfil();
    toast.success("Alterações guardadas.");
  };

  const terminarSessao = async () => { await sair(); toast.success("Sessão terminada."); navegar({ to: "/mapa" }); };

  return (
    <main className="app-shell">
      <header className="cabecalho-app"><div className="logo-luisvan text-xl">LUISVAN</div><h1 className="flex-1">Perfil</h1><Button variant="ghost" size="icon" onClick={terminarSessao}><LogOut className="size-5" /></Button></header>
      <section className="mx-auto grid max-w-5xl gap-4 p-4 lg:grid-cols-[360px_1fr]">
        <aside className="cartao-app p-5">
          <div className="flex items-center gap-4"><CircleUser className="size-20 text-muted-foreground" /><div><h1>{perfil?.nome || "Utilizador LUISVAN"}</h1><div className="mt-2"><BadgeNivel nivel={perfil?.nivel ?? calcularNivel(perfil?.pontos ?? 0)} /></div><div className="mt-3 flex items-center gap-2 font-extrabold text-accent"><Star className="size-5" />{perfil?.pontos ?? 0} Pontos</div></div></div>
          <form onSubmit={guardar} className="mt-6 space-y-4"><label className="block space-y-1"><span>Nome</span><input className="campo-app" value={nome} onChange={(e) => definirNome(e.target.value)} maxLength={80} /></label><label className="block space-y-1"><span>Telefone</span><input className="campo-app" value={telefone} onChange={(e) => definirTelefone(formatarTelefoneAngola(e.target.value))} /></label><Button type="submit" variant="primario" className="w-full"><Save className="size-4" />Guardar Alterações</Button></form>
        </aside>
        <div className="space-y-4">
          <section className="grid grid-cols-2 gap-3"><div className="cartao-app p-4"><Siren className="mb-2 size-5 text-primary" /><p className="text-2xl font-extrabold">{incidentes.length}</p><p className="text-sm text-muted-foreground">Incidentes reportados</p></div><div className="cartao-app p-4"><CheckCircle2 className="mb-2 size-5 text-success" /><p className="text-2xl font-extrabold">{confirmacoesRecebidas}</p><p className="text-sm text-muted-foreground">Confirmações recebidas</p></div><div className="cartao-app p-4"><Vote className="mb-2 size-5 text-accent" /><p className="text-2xl font-extrabold">{votosDados}</p><p className="text-sm text-muted-foreground">Votos dados</p></div><div className="cartao-app p-4"><CalendarDays className="mb-2 size-5 text-water" /><p className="text-2xl font-extrabold">{diasActivo}</p><p className="text-sm text-muted-foreground">Dias activo</p></div></section>
          <section className="cartao-app p-5"><h2>Histórico de pontos</h2><div className="mt-4 space-y-3">{historico.map((item) => <div key={item.id} className="flex items-center justify-between rounded-xl bg-muted p-3"><span className="font-semibold">{item.pontos > 0 ? "+" : ""}{item.pontos} pts — {item.motivo}</span><span className="text-sm text-muted-foreground">{tempoRelativo(item.criado_em)}</span></div>)}{historico.length === 0 && <p className="text-muted-foreground">Ainda não tens pontos registados.</p>}</div></section>
        </div>
      </section>
    </main>
  );
}
