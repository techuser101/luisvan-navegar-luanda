import type { Tables } from "@/integrations/supabase/types";

export type TipoIncidente = "engarrafamento" | "acidente" | "obras" | "buraco" | "alagamento" | "outro";
export type NivelUtilizador = "Iniciante" | "Colaborador" | "Expert" | "Guardião";
export type Incidente = Tables<"incidentes">;
export type Perfil = Tables<"perfis">;
export type HistoricoPontos = Tables<"historico_pontos">;

export const centroLuanda: [number, number] = [-8.8368, 13.2343];

export const tiposIncidente: Array<{ tipo: TipoIncidente; nome: string; cor: string }> = [
  { tipo: "engarrafamento", nome: "Engarrafamento", cor: "var(--cor-acento)" },
  { tipo: "acidente", nome: "Acidente", cor: "var(--cor-perigo)" },
  { tipo: "obras", nome: "Obras", cor: "var(--cor-aviso)" },
  { tipo: "buraco", nome: "Buraco", cor: "var(--cor-buraco)" },
  { tipo: "alagamento", nome: "Alagamento", cor: "var(--cor-agua)" },
  { tipo: "outro", nome: "Outro", cor: "var(--cor-neutra)" },
];

export function nomeTipoIncidente(tipo: string) {
  return tiposIncidente.find((item) => item.tipo === tipo)?.nome ?? "Outro";
}

export function calcularNivel(pontos: number): NivelUtilizador {
  if (pontos >= 1000) return "Guardião";
  if (pontos >= 500) return "Expert";
  if (pontos >= 100) return "Colaborador";
  return "Iniciante";
}

export function tempoRelativo(data: string | null): string {
  if (!data) return "agora mesmo";
  const diff = Date.now() - new Date(data).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "agora mesmo";
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h}h`;
  return `há ${Math.floor(h / 24)} dias`;
}

export function formatarTelefoneAngola(valor: string) {
  return valor.replace(/[^+\d ]/g, "").slice(0, 16);
}

export function distanciaMetros(a: [number, number], b: [number, number]) {
  const raioTerra = 6371000;
  const lat1 = (a[0] * Math.PI) / 180;
  const lat2 = (b[0] * Math.PI) / 180;
  const deltaLat = ((b[0] - a[0]) * Math.PI) / 180;
  const deltaLon = ((b[1] - a[1]) * Math.PI) / 180;
  const x = Math.sin(deltaLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;
  return 2 * raioTerra * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

export function incidentePertoDaRota(incidente: Incidente, coordenadas: Array<[number, number]>, limite = 500) {
  return coordenadas.some((ponto) => distanciaMetros([incidente.latitude, incidente.longitude], ponto) <= limite);
}
