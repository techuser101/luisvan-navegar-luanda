import { Navigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { usarAutenticacao } from "@/contexts/ContextoAutenticacao";

export function RotaProtegida({ children }: { children: ReactNode }) {
  const { utilizador, carregando } = usarAutenticacao();
  if (carregando) return <div className="estado-pagina">A carregar...</div>;
  if (!utilizador) return <Navigate to="/entrar" />;
  return <>{children}</>;
}
