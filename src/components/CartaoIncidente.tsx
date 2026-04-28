import { Check, X } from "lucide-react";
import { BadgeTipo, IconeTipo } from "@/components/BadgeTipo";
import { Button } from "@/components/ui/button";
import { tempoRelativo, type Incidente } from "@/lib/luisvan";

interface PropsCartaoIncidente {
  incidente: Incidente;
  bairro?: string;
  aoConfirmar?: (incidente: Incidente) => void;
  aoNegar?: (incidente: Incidente) => void;
  aoSeleccionar?: (incidente: Incidente) => void;
}

export function CartaoIncidente({ incidente, bairro = "Luanda", aoConfirmar, aoNegar, aoSeleccionar }: PropsCartaoIncidente) {
  return (
    <article className="cartao-incidente" onClick={() => aoSeleccionar?.(incidente)}>
      <div className="flex items-start gap-3">
        <span className={`marcador-mini marcador-${incidente.tipo}`}>
          <IconeTipo tipo={incidente.tipo} className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <BadgeTipo tipo={incidente.tipo} />
            <span className="texto-suave text-[13px]">{tempoRelativo(incidente.criado_em)}</span>
          </div>
          <p className="line-clamp-2 text-[15px] font-medium text-foreground">
            {incidente.descricao || "Incidente reportado pela comunidade"}
          </p>
          <p className="mt-1 text-[13px] text-muted-foreground">{bairro}</p>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="rounded-full bg-success-soft px-3 py-1 text-[13px] font-semibold text-success">
          {incidente.confirmacoes} confirmações
        </span>
        {(aoConfirmar || aoNegar) && (
          <div className="flex gap-2">
            <Button size="sm" variant="softSuccess" onClick={(evento) => { evento.stopPropagation(); aoConfirmar?.(incidente); }}>
              <Check className="size-4" /> Confirmar
            </Button>
            <Button size="sm" variant="softDanger" onClick={(evento) => { evento.stopPropagation(); aoNegar?.(incidente); }}>
              <X className="size-4" /> Negar
            </Button>
          </div>
        )}
      </div>
    </article>
  );
}
