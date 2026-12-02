import { NavLink, Outlet } from "react-router";
import { useAuth } from "@/lib/auth/auth-context";
import { cn } from "@/lib/utils/cn";

const navItems = [
  { to: "/", label: "Início" },
  { to: "/rodada", label: "Rodada" },
  { to: "/jogadores", label: "Jogadores" },
  { to: "/estatisticas", label: "Estatísticas" },
  { to: "/mais", label: "Mais" },
] as const;

export function AppLayout() {
  const { profile, signOut } = useAuth();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2"
      >
        Pular para o conteúdo
      </a>

      <header className="border-b bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4">
          <div>
            <p className="text-sm font-medium text-brand">Futebas</p>
            <p className="text-sm text-muted">Gestão simples. Times justos.</p>
          </div>
          <div className="flex items-center gap-3">
            {profile ? (
              <span className="hidden text-sm text-muted sm:inline">{profile.display_name}</span>
            ) : null}
            <button
              type="button"
              onClick={() => void signOut()}
              className="rounded-md border px-3 py-2 text-sm font-medium text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <main id="conteudo" className="mx-auto max-w-5xl px-4 py-6 pb-24 md:pb-8">
        <Outlet />
      </main>

      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 border-t bg-surface md:static md:border-t-0 md:border-b"
      >
        <ul className="mx-auto grid max-w-5xl grid-cols-5 md:flex md:gap-2 md:px-4 md:py-2">
          {navItems.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  cn(
                    "flex min-h-14 items-center justify-center px-2 text-sm font-medium md:min-h-11 md:rounded-md md:px-4",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                    isActive ? "text-brand" : "text-muted hover:text-foreground",
                  )
                }
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
