import { createFileRoute } from "@tanstack/react-router";
import { CircleUser, Star, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { BadgeNivel } from "@/components/BadgeNivel";
import { usarAutenticacao } from "@/contexts/ContextoAutenticacao";
import { supabase } from "@/integrations/supabase/client";
import type { Perfil } from "@/lib/luisvan";

export const Route = createFileRoute("/ranking")({
  head: () => ({ meta: [{ title: "Ranking — LUISVAN" }, { name: "description", content: "Classificação dos guardiões de Luanda." }] }),
  component: TabelaClassificacao,
});

function medalha(posicao: number) { return posicao === 1 ? "🥇" : posicao === 2 ? "🥈" : posicao === 3 ? "🥉" : `#${posicao}`; }

function TabelaClassificacao() {
  const { utilizador } = usarAutenticacao();
  const [perfis, definirPerfis] = useState<Perfil[]>([]);
  const carregar = async () => { const { data } = await supabase.from("perfis").select("*").order("pontos", { ascending: false }).limit(20); definirPerfis(data ?? []); };
  useEffect(() => { void carregar(); const canal = supabase.channel("ranking-ao-vivo").on("postgres_changes", { event: "*", schema: "public", table: "perfis" }, () => void carregar()).subscribe(); return () => { supabase.removeChannel(canal); }; }, []);

  return <main className="app-shell"><header className="cabecalho-app"><div className="logo-luisvan text-xl">LUISVAN</div><h1 className="flex-1">Guardiões de Luanda 🏆</h1></header><section className="mx-auto max-w-3xl p-4"><p className="mb-5 text-muted-foreground">Os utilizadores que mais contribuem para a comunidade</p><div className="cartao-app divide-y overflow-hidden">{perfis.map((perfil, indice) => <div key={perfil.id} className={`flex items-center gap-3 p-4 ${perfil.id === utilizador?.id ? "bg-primary/10" : ""}`}><div className="w-11 text-center text-lg font-extrabold text-primary">{medalha(indice + 1)}</div><CircleUser className="size-10 text-muted-foreground" /><div className="min-w-0 flex-1"><p className="truncate font-bold">{perfil.nome || "Utilizador LUISVAN"}</p><BadgeNivel nivel={perfil.nivel} /></div><div className="flex items-center gap-1 font-extrabold text-accent"><Star className="size-4" />{perfil.pontos}</div></div>)}{perfis.length === 0 && <div className="p-8 text-center text-muted-foreground"><Trophy className="mx-auto mb-3 size-10" />Ainda não há guardiões classificados.</div>}</div></section></main>;
}
