import { useEffect, useState, type ComponentType } from "react";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/mapa")({
  head: () => ({ meta: [{ title: "Mapa — LUISVAN" }, { name: "description", content: "Mapa em tempo real com incidentes de trânsito em Luanda." }] }),
  component: MapaPrincipal,
});

function EsqueletoMapa() {
  return (
    <main className="app-shell">
      <header className="cabecalho-app">
        <div className="logo-luisvan text-xl">LUISVAN</div>
        <div className="h-11 flex-1 rounded-xl bg-muted animate-pulse" />
        <div className="size-10 rounded-full bg-muted animate-pulse" />
      </header>
      <div className="flex gap-2 border-b border-border bg-card px-4 py-2">
        {Array.from({ length: 5 }).map((_, indice) => <div key={indice} className="h-9 w-28 rounded-full bg-muted animate-pulse" />)}
      </div>
      <div className="mapa-luisvan grid place-items-center bg-[linear-gradient(135deg,var(--cor-fundo),var(--cor-cartao))]">
        <div className="text-center">
          <div className="mx-auto mb-4 size-14 rounded-full bg-primary/10 animate-pulse" />
          <p className="font-semibold text-foreground">A abrir o mapa de Luanda...</p>
          <p className="text-sm text-muted-foreground">A preparar incidentes em tempo real</p>
        </div>
      </div>
    </main>
  );
}

function MapaPrincipal() {
  const [ComponenteMapa, definirComponenteMapa] = useState<ComponentType | null>(null);

  useEffect(() => {
    let activo = true;
    import("@/components/MapaIncidentes").then((modulo) => {
      if (activo) definirComponenteMapa(() => modulo.MapaIncidentes);
    });
    return () => { activo = false; };
  }, []);

  if (!ComponenteMapa) return <EsqueletoMapa />;
  return <ComponenteMapa />;
}
