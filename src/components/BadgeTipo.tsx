import { AlertOctagon, AlertTriangle, CircleDot, Construction, Droplets, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { nomeTipoIncidente, type TipoIncidente } from "@/lib/luisvan";

const icones = {
  engarrafamento: AlertTriangle,
  acidente: AlertOctagon,
  obras: Construction,
  buraco: CircleDot,
  alagamento: Droplets,
  outro: Info,
};

export function IconeTipo({ tipo, className }: { tipo: TipoIncidente | string; className?: string }) {
  const Icone = icones[(tipo as TipoIncidente) in icones ? (tipo as TipoIncidente) : "outro"];
  return <Icone className={className} />;
}

export function BadgeTipo({ tipo }: { tipo: TipoIncidente | string }) {
  return (
    <span className={cn("badge-tipo", `badge-tipo-${tipo}`)}>
      <IconeTipo tipo={tipo} className="size-3.5" />
      {nomeTipoIncidente(tipo)}
    </span>
  );
}
