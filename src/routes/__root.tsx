import { Outlet, Link, createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import { Toaster } from "@/components/ui/sonner";
import { ProvedorAutenticacao } from "@/contexts/ContextoAutenticacao";
import { BarraNavegacaoInferior } from "@/components/BarraNavegacaoInferior";
import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="estado-pagina px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-primary">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Página não encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">A página que procuras não existe ou foi movida.</p>
        <div className="mt-6">
          <Link to="/mapa" className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">
            Voltar ao mapa
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "LUISVAN — Trânsito comunitário em Luanda" },
      { name: "description", content: "Reporta incidentes, acompanha o trânsito em tempo real e encontra rotas alternativas em Luanda." },
      { name: "author", content: "LUISVAN" },
      { property: "og:title", content: "LUISVAN — Trânsito comunitário em Luanda" },
      { property: "og:description", content: "Mapa comunitário de incidentes e rotas alternativas para Angola." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-AO">
      <head><HeadContent /></head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  return (
    <ProvedorAutenticacao>
      <Outlet />
      <BarraNavegacaoInferior />
      <Toaster richColors position="top-center" />
    </ProvedorAutenticacao>
  );
}
