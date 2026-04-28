import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Perfil } from "@/lib/luisvan";

interface ValorContextoAutenticacao {
  utilizador: User | null;
  perfil: Perfil | null;
  pontos: number;
  carregando: boolean;
  recarregarPerfil: () => Promise<void>;
  sair: () => Promise<void>;
}

const ContextoAutenticacao = createContext<ValorContextoAutenticacao | undefined>(undefined);

export function ProvedorAutenticacao({ children }: { children: ReactNode }) {
  const [utilizador, definirUtilizador] = useState<User | null>(null);
  const [perfil, definirPerfil] = useState<Perfil | null>(null);
  const [carregando, definirCarregando] = useState(true);

  const carregarPerfil = async (id: string) => {
    const { data } = await supabase.from("perfis").select("*").eq("id", id).maybeSingle();
    definirPerfil(data ?? null);
  };

  const recarregarPerfil = async () => {
    if (utilizador) await carregarPerfil(utilizador.id);
  };

  useEffect(() => {
    const { data: subscricao } = supabase.auth.onAuthStateChange((_, sessao) => {
      const novoUtilizador = sessao?.user ?? null;
      definirUtilizador(novoUtilizador);
      if (novoUtilizador) {
        setTimeout(() => void carregarPerfil(novoUtilizador.id), 0);
      } else {
        definirPerfil(null);
      }
      definirCarregando(false);
    });

    supabase.auth.getSession().then(({ data }) => {
      const novoUtilizador = data.session?.user ?? null;
      definirUtilizador(novoUtilizador);
      if (novoUtilizador) void carregarPerfil(novoUtilizador.id);
      definirCarregando(false);
    });

    return () => subscricao.subscription.unsubscribe();
  }, []);

  const valor = useMemo(
    () => ({
      utilizador,
      perfil,
      pontos: perfil?.pontos ?? 0,
      carregando,
      recarregarPerfil,
      sair: async () => {
        await supabase.auth.signOut();
        definirUtilizador(null);
        definirPerfil(null);
      },
    }),
    [utilizador, perfil, carregando],
  );

  return <ContextoAutenticacao.Provider value={valor}>{children}</ContextoAutenticacao.Provider>;
}

export function usarAutenticacao() {
  const contexto = useContext(ContextoAutenticacao);
  if (!contexto) throw new Error("usarAutenticacao deve ser usado dentro do ProvedorAutenticacao");
  return contexto;
}
