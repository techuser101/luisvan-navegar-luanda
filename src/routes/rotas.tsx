import { useEffect, useMemo, useState, type ComponentType } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { MapPin, Navigation, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { BadgeTipo } from "@/components/BadgeTipo";
import { supabase } from "@/integrations/supabase/client";
import { incidentePertoDaRota, type Incidente } from "@/lib/luisvan";

interface ResultadoGeocoding { lat: string; lon: string; display_name: string; }
interface RotaCalculada { coordenadas: Array<[number, number]>; distanciaKm: number; duracaoMin: number; origem: [number, number]; destino: [number, number]; }
interface PropsMapaRotas { rota: RotaCalculada | null; incidentesNaRota: Incidente[]; }

export const Route = createFileRoute("/rotas")({
  head: () => ({ meta: [{ title: "Rotas — LUISVAN" }, { name: "description", content: "Sugestão de rotas alternativas em Luanda com incidentes activos." }] }),
  component: RotasAlternativas,
});

async function geocodificar(endereco: string): Promise<[number, number] | null> {
  const resposta = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(`${endereco}, Angola`)}&format=json&limit=1&countrycodes=ao`);
  const dados = (await resposta.json()) as ResultadoGeocoding[];
  if (!dados[0]) return null;
  return [Number(dados[0].lat), Number(dados[0].lon)];
}

function RotasAlternativas() {
  const [origemTexto, definirOrigemTexto] = useState("");
  const [destinoTexto, definirDestinoTexto] = useState("");
  const [rota, definirRota] = useState<RotaCalculada | null>(null);
  const [incidentes, definirIncidentes] = useState<Incidente[]>([]);
  const [carregando, definirCarregando] = useState(false);
  const [MapaRotas, definirMapaRotas] = useState<ComponentType<PropsMapaRotas> | null>(null);

  useEffect(() => {
    supabase.from("incidentes").select("*").eq("activo", true).gt("expira_em", new Date().toISOString()).limit(200).then(({ data }) => definirIncidentes(data ?? []));
    let activo = true;
    import("@/components/MapaRotas").then((modulo) => { if (activo) definirMapaRotas(() => modulo.MapaRotas); });
    return () => { activo = false; };
  }, []);

  const incidentesNaRota = useMemo(() => rota ? incidentes.filter((incidente) => incidentePertoDaRota(incidente, rota.coordenadas, 500)) : [], [incidentes, rota]);

  const verRotas = async () => {
    if (!origemTexto.trim() || !destinoTexto.trim()) { toast.error("Preenche a origem e o destino."); return; }
    definirCarregando(true);
    try {
      const [origem, destino] = await Promise.all([geocodificar(origemTexto), geocodificar(destinoTexto)]);
      if (!origem || !destino) { toast.error("Não encontrámos um dos endereços em Angola."); return; }
      const resposta = await fetch(`https://router.project-osrm.org/route/v1/driving/${origem[1]},${origem[0]};${destino[1]},${destino[0]}?overview=full&geometries=geojson`);
      const dados = await resposta.json();
      const primeiraRota = dados.routes?.[0];
      if (!primeiraRota) { toast.error("Não foi possível calcular a rota."); return; }
      definirRota({ origem, destino, coordenadas: primeiraRota.geometry.coordinates.map(([lon, lat]: [number, number]) => [lat, lon]), distanciaKm: primeiraRota.distance / 1000, duracaoMin: primeiraRota.duration / 60 });
    } catch {
      toast.error("Erro ao calcular a rota. Tenta novamente.");
    } finally {
      definirCarregando(false);
    }
  };

  return (
    <main className="app-shell">
      <header className="cabecalho-app"><div className="logo-luisvan text-xl">LUISVAN</div><h1 className="flex-1">Rotas alternativas</h1></header>
      <section className="mx-auto grid max-w-6xl gap-4 p-4 lg:grid-cols-[380px_1fr]">
        <aside className="cartao-app space-y-4 p-4">
          <label className="block space-y-1"><span>Origem</span><span className="relative block"><MapPin className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input className="campo-app pl-10" placeholder="Ex: Mutamba, Luanda" value={origemTexto} onChange={(e) => definirOrigemTexto(e.target.value)} /></span></label>
          <label className="block space-y-1"><span>Destino</span><span className="relative block"><Navigation className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input className="campo-app pl-10" placeholder="Ex: Talatona, Luanda" value={destinoTexto} onChange={(e) => definirDestinoTexto(e.target.value)} /></span></label>
          <Button variant="primario" className="w-full" onClick={verRotas} disabled={carregando}><Search className="size-4" />{carregando ? "A procurar..." : "Ver Rotas"}</Button>
          {rota ? <div className="space-y-3 border-t pt-4"><div className="grid grid-cols-2 gap-3"><div className="rounded-xl bg-muted p-3"><p className="text-sm text-muted-foreground">Distância</p><strong>{rota.distanciaKm.toFixed(1)} km</strong></div><div className="rounded-xl bg-muted p-3"><p className="text-sm text-muted-foreground">Duração</p><strong>{Math.round(rota.duracaoMin)} min</strong></div></div>{incidentesNaRota.length ? <div className="rounded-xl bg-warning/20 p-3 font-semibold text-foreground">⚠️ Há {incidentesNaRota.length} incidente(s) nesta rota</div> : <div className="rounded-xl bg-success-soft p-3 font-semibold text-success">✓ Rota sem incidentes reportados</div>}<div className="space-y-2">{incidentesNaRota.map((incidente) => <div key={incidente.id} className="rounded-lg border p-2"><BadgeTipo tipo={incidente.tipo} /><p className="mt-1 text-sm text-muted-foreground">{incidente.descricao || "Sem descrição"}</p></div>)}</div></div> : <div className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">Indica a origem e destino para veres a melhor rota.</div>}
        </aside>
        <section className="cartao-app overflow-hidden">{MapaRotas ? <MapaRotas rota={rota} incidentesNaRota={incidentesNaRota} /> : <div className="estado-pagina min-h-[460px]">A abrir o mapa...</div>}</section>
      </section>
    </main>
  );
}
