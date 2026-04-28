import { useEffect, useMemo, useRef, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import { Menu, Bell, User, Plus, Search, Check, X, LocateFixed } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CartaoIncidente } from "@/components/CartaoIncidente";
import { IconeTipo } from "@/components/BadgeTipo";
import { supabase } from "@/integrations/supabase/client";
import { usarAutenticacao } from "@/contexts/ContextoAutenticacao";
import { centroLuanda, nomeTipoIncidente, tempoRelativo, tiposIncidente, type Incidente, type TipoIncidente } from "@/lib/luisvan";

function ControladorMapa({ incidente }: { incidente: Incidente | null }) {
  const mapa = useMap();
  useEffect(() => {
    if (incidente) mapa.flyTo([incidente.latitude, incidente.longitude], 16, { duration: 0.8 });
  }, [incidente, mapa]);
  return null;
}

function criarIcone(tipo: string) {
  const cor = tiposIncidente.find((item) => item.tipo === tipo)?.cor ?? "var(--cor-neutra)";
  const html = renderToStaticMarkup(<IconeTipo tipo={tipo} className="size-5" />);
  return L.divIcon({
    html: `<div class="icone-mapa" style="--cor-marcador:${cor}">${html}</div>`,
    className: "",
    iconSize: [42, 42],
    iconAnchor: [21, 42],
    popupAnchor: [0, -38],
  });
}

export function MapaIncidentes() {
  const { utilizador, recarregarPerfil } = usarAutenticacao();
  const [incidentes, definirIncidentes] = useState<Incidente[]>([]);
  const [filtro, definirFiltro] = useState<TipoIncidente | "todos">("todos");
  const [drawerAberto, definirDrawerAberto] = useState(false);
  const [modalAberto, definirModalAberto] = useState(false);
  const [incidenteSeleccionado, definirIncidenteSeleccionado] = useState<Incidente | null>(null);
  const [tipo, definirTipo] = useState<TipoIncidente>("engarrafamento");
  const [descricao, definirDescricao] = useState("");
  const [localizacao, definirLocalizacao] = useState<[number, number] | null>(null);
  const [manual, definirManual] = useState(false);
  const [latitudeManual, definirLatitudeManual] = useState(String(centroLuanda[0]));
  const [longitudeManual, definirLongitudeManual] = useState(String(centroLuanda[1]));
  const popupRefs = useRef<Record<string, L.Popup | null>>({});

  const incidentesFiltrados = useMemo(() => incidentes.filter((incidente) => filtro === "todos" || incidente.tipo === filtro), [incidentes, filtro]);

  const carregarIncidentes = async () => {
    const { data, error } = await supabase
      .from("incidentes")
      .select("*")
      .eq("activo", true)
      .gt("expira_em", new Date().toISOString())
      .order("criado_em", { ascending: false });
    if (error) toast.error("Erro ao carregar incidentes.");
    definirIncidentes(data ?? []);
  };

  useEffect(() => {
    void carregarIncidentes();
    const canal = supabase.channel("incidentes-ao-vivo").on("postgres_changes", { event: "*", schema: "public", table: "incidentes" }, () => void carregarIncidentes()).subscribe();
    const verificador = window.setInterval(async () => {
      const expirados = incidentes.filter((incidente) => new Date(incidente.expira_em).getTime() < Date.now());
      await Promise.all(expirados.map((incidente) => supabase.from("incidentes").update({ activo: false }).eq("id", incidente.id)));
      if (expirados.length) void carregarIncidentes();
    }, 300000);
    return () => { supabase.removeChannel(canal); window.clearInterval(verificador); };
  }, [incidentes.length]);

  const abrirReporte = () => {
    if (!utilizador) { toast.info("Tens de iniciar sessão para reportar incidentes"); window.location.href = "/entrar"; return; }
    definirModalAberto(true);
    navigator.geolocation.getCurrentPosition(
      (posicao) => { definirLocalizacao([posicao.coords.latitude, posicao.coords.longitude]); definirManual(false); },
      () => { definirManual(true); toast.info("GPS indisponível. Introduz a localização manualmente."); },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  const votar = async (incidente: Incidente, tipoVoto: "confirmar" | "negar") => {
    if (!utilizador) { toast.info("Tens de iniciar sessão para votar."); return; }
    const { error } = await supabase.from("votos_incidentes").insert({ incidente_id: incidente.id, utilizador_id: utilizador.id, tipo_voto: tipoVoto });
    if (error?.code === "23505") { toast.error("Já votaste neste incidente."); return; }
    if (error) { toast.error("Erro ao votar. Tenta novamente."); return; }
    toast.success("Voto registado! +2 pontos");
    await recarregarPerfil();
    void carregarIncidentes();
  };

  const reportar = async () => {
    if (!utilizador) return;
    const coordenadas = manual ? [Number(latitudeManual), Number(longitudeManual)] as [number, number] : localizacao;
    if (!coordenadas || Number.isNaN(coordenadas[0]) || Number.isNaN(coordenadas[1])) { toast.error("Localização inválida."); return; }
    const { error } = await supabase.from("incidentes").insert({ utilizador_id: utilizador.id, tipo, latitude: coordenadas[0], longitude: coordenadas[1], descricao: descricao.trim() || null });
    if (error) { toast.error("Erro ao reportar. Tenta novamente."); return; }
    definirModalAberto(false); definirDescricao(""); await recarregarPerfil(); toast.success("Incidente reportado! +10 pontos 🎉"); void carregarIncidentes();
  };

  return (
    <main className="app-shell relative overflow-hidden">
      <header className="cabecalho-app">
        <div className="logo-luisvan text-xl">LUISVAN</div>
        <div className="relative flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input className="campo-app pl-10" placeholder="Pesquisar rua ou bairro em Luanda" /></div>
        <Bell className="size-5 text-muted-foreground" /><User className="size-5 text-muted-foreground" />
      </header>

      <div className="flex gap-2 overflow-x-auto border-b border-border bg-card px-4 py-2">
        <button className={`rounded-full px-4 py-2 text-sm font-semibold ${filtro === "todos" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`} onClick={() => definirFiltro("todos")}>Todos</button>
        {tiposIncidente.filter((item) => item.tipo !== "outro").map((item) => <button key={item.tipo} className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${filtro === item.tipo ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`} onClick={() => definirFiltro(item.tipo)}>{item.nome}</button>)}
      </div>

      <MapContainer center={centroLuanda} zoom={13} className="mapa-luisvan">
        <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <ControladorMapa incidente={incidenteSeleccionado} />
        {incidentesFiltrados.map((incidente) => (
          <Marker key={incidente.id} position={[incidente.latitude, incidente.longitude]} icon={criarIcone(incidente.tipo)} eventHandlers={{ click: () => definirIncidenteSeleccionado(incidente) }}>
            <Popup ref={(ref) => { popupRefs.current[incidente.id] = ref; }}>
              <div className="space-y-2">
                <h2>{nomeTipoIncidente(incidente.tipo)}</h2>
                <p className="text-sm text-muted-foreground">{incidente.descricao || "Sem descrição"}</p>
                <p className="text-xs text-muted-foreground">{tempoRelativo(incidente.criado_em)}</p>
                <p className="text-sm font-semibold">{incidente.confirmacoes} confirmações · {incidente.negacoes} negações</p>
                <div className="flex gap-2"><Button size="sm" variant="softSuccess" onClick={() => votar(incidente, "confirmar")}><Check className="size-4" /> Confirmar</Button><Button size="sm" variant="softDanger" onClick={() => votar(incidente, "negar")}><X className="size-4" /> Negar</Button></div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      <button className="fixed bottom-24 left-4 z-50 flex items-center gap-2 rounded-full bg-card px-4 py-3 font-bold text-foreground shadow-xl" onClick={() => definirDrawerAberto(true)}><Menu className="size-5" /> Incidentes</button>
      <button className="fixed bottom-24 right-5 z-50 grid size-16 place-items-center rounded-full bg-accent text-accent-foreground shadow-2xl transition-transform hover:scale-105" onClick={abrirReporte} aria-label="Reportar"><Plus className="size-8" /></button>

      {drawerAberto && <div className="fixed inset-0 z-50 bg-foreground/20" onClick={() => definirDrawerAberto(false)}><aside className="cartao-app h-full w-[min(390px,88vw)] overflow-y-auto rounded-none p-4" onClick={(e) => e.stopPropagation()}><div className="mb-4 flex items-center justify-between"><h1>Incidentes activos</h1><Button variant="ghost" size="icon" onClick={() => definirDrawerAberto(false)}><X className="size-5" /></Button></div><div className="space-y-3">{incidentesFiltrados.map((incidente) => <CartaoIncidente key={incidente.id} incidente={incidente} aoConfirmar={(i) => votar(i, "confirmar")} aoNegar={(i) => votar(i, "negar")} aoSeleccionar={(i) => { definirIncidenteSeleccionado(i); definirDrawerAberto(false); }} />)}{incidentesFiltrados.length === 0 && <p className="texto-suave">Sem incidentes activos neste filtro.</p>}</div></aside></div>}

      {modalAberto && <div className="fixed inset-0 z-50 grid place-items-end bg-foreground/30 p-0 sm:place-items-center sm:p-4"><section className="cartao-app w-full max-w-xl rounded-b-none p-5 sm:rounded-xl"><div className="mb-4 flex items-center justify-between"><h1>Reportar Incidente</h1><Button variant="ghost" size="icon" onClick={() => definirModalAberto(false)}><X className="size-5" /></Button></div><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{tiposIncidente.map((item) => <button key={item.tipo} className={`rounded-xl border p-3 text-left font-semibold transition ${tipo === item.tipo ? "border-primary bg-primary/10 text-primary" : "border-border bg-card"}`} onClick={() => definirTipo(item.tipo)}><IconeTipo tipo={item.tipo} className="mb-2 size-5" />{item.nome}</button>)}</div><label className="mt-4 block space-y-1"><span>Descrição</span><textarea className="campo-app min-h-24" placeholder="Descreve brevemente..." value={descricao} maxLength={300} onChange={(e) => definirDescricao(e.target.value)} /></label><div className="mt-4 rounded-xl bg-muted p-3 text-sm text-muted-foreground"><LocateFixed className="mr-2 inline size-4" />{manual ? "GPS indisponível. Introduz a localização manualmente." : "A usar a tua localização actual"}</div>{manual && <div className="mt-3 grid grid-cols-2 gap-2"><input className="campo-app" value={latitudeManual} onChange={(e) => definirLatitudeManual(e.target.value)} /><input className="campo-app" value={longitudeManual} onChange={(e) => definirLongitudeManual(e.target.value)} /></div>}<Button variant="luisvan" className="mt-5 w-full" onClick={reportar}>Reportar Agora</Button></section></div>}
      <style>{`.icone-mapa{height:42px;width:42px;display:grid;place-items:center;border-radius:999px;background:var(--cor-cartao);color:var(--cor-marcador);border:3px solid var(--cor-marcador);box-shadow:0 10px 22px rgba(30,41,59,.22);}`}</style>
    </main>
  );
}
