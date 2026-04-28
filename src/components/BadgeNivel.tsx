import { cn } from "@/lib/utils";
import type { NivelUtilizador } from "@/lib/luisvan";

export function BadgeNivel({ nivel }: { nivel: NivelUtilizador | string }) {
  return <span className={cn("badge-nivel", `badge-nivel-${nivel.toLowerCase()}`)}>{nivel}</span>;
}
