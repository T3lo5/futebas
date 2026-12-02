import { Link } from "react-router";

const items = [
  {
    to: "/historico",
    title: "Histórico",
    description: "Rodadas e partidas anteriores, com resultados.",
  },
  {
    to: "/financeiro",
    title: "Financeiro",
    description: "Mensalidades e pagamentos. Área administrativa privada.",
  },
  {
    to: "/publico",
    title: "Consulta pública",
    description: "Visualização pública de informações esportivas autorizadas.",
  },
  {
    to: "/configuracoes",
    title: "Configurações",
    description: "Configurações do aplicativo e parâmetros administrativos.",
  },
];

export function MorePage() {
  return (
    <section className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Mais</h1>
        <p className="text-sm text-muted">Acesso a áreas administrativas e configurações.</p>
      </header>

      <div className="grid gap-3">
        {items.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="rounded-xl border bg-surface p-4 transition-colors hover:border-brand/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <p className="font-medium">{item.title}</p>
            <p className="mt-1 text-sm text-muted">{item.description}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
