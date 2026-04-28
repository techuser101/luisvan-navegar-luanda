import { Link, useLocation } from "@tanstack/react-router";
import { GitFork, Map, Trophy, User } from "lucide-react";

const itens = [
  { destino: "/mapa", nome: "Mapa", Icone: Map },
  { destino: "/rotas", nome: "Rotas", Icone: GitFork },
  { destino: "/ranking", nome: "Ranking", Icone: Trophy },
  { destino: "/perfil", nome: "Perfil", Icone: User },
] as const;

export function BarraNavegacaoInferior() {
  const localizacao = useLocation();
  if (["/entrar", "/criar-conta"].includes(localizacao.pathname)) return null;

  return (
    <nav className="barra-inferior" aria-label="Navegação principal">
      {itens.map(({ destino, nome, Icone }) => (
        <Link key={destino} to={destino} className="item-navegacao" activeProps={{ className: "item-navegacao activo" }}>
          <Icone className="size-5" />
          <span>{nome}</span>
        </Link>
      ))}
    </nav>
  );
}
