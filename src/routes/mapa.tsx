import { lazy, Suspense, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

const MapaIncidentes = lazy(() => import("@/components/MapaIncidentes").then((modulo) => ({ default: modulo.MapaIncidentes })));

export const Route = createFileRoute("/mapa")({
  head: () => ({ meta: [{ title: "Mapa — LUISVAN" }, { name: "description", content: "Mapa em tempo real com incidentes de trânsito em Luanda." }] }),
  component: MapaPrincipal,
});

function MapaPrincipal() {
  const [navegadorPronto, definirNavegadorPronto] = useState(false);

  useEffect(() => {
    definirNavegadorPronto(true);
  }, []);

  if (!navegadorPronto) return <div className="estado-pagina">A abrir o mapa...</div>;

  return <Suspense fallback={<div className="estado-pagina">A abrir o mapa...</div>}><MapaIncidentes /></Suspense>;
}
