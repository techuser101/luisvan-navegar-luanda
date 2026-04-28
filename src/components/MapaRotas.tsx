import { MapContainer, Marker, Polyline, Popup, TileLayer } from "react-leaflet";
import { centroLuanda, type Incidente } from "@/lib/luisvan";

interface RotaCalculada {
  coordenadas: Array<[number, number]>;
  origem: [number, number];
  destino: [number, number];
}

interface PropriedadesMapaRotas {
  rota: RotaCalculada | null;
  incidentesNaRota: Incidente[];
}

export function MapaRotas({ rota, incidentesNaRota }: PropriedadesMapaRotas) {
  return (
    <MapContainer center={rota?.origem ?? centroLuanda} zoom={12} className="h-[68vh] min-h-[460px] w-full">
      <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {rota && (
        <>
          <Marker position={rota.origem}>
            <Popup>Origem</Popup>
          </Marker>
          <Marker position={rota.destino}>
            <Popup>Destino</Popup>
          </Marker>
          <Polyline positions={rota.coordenadas} pathOptions={{ color: "#3B82F6", weight: 5 }} />
        </>
      )}
      {incidentesNaRota.map((incidente) => (
        <Marker key={incidente.id} position={[incidente.latitude, incidente.longitude]}>
          <Popup>{incidente.descricao || "Incidente na rota"}</Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
