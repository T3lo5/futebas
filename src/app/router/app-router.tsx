import { createBrowserRouter, RouterProvider } from "react-router";
import { AppLayout } from "@/components/shared/app-layout";
import { AdminGuard } from "@/components/shared/admin-guard";
import { LoginPage } from "@/features/auth/login-page";
import { DashboardPage } from "@/features/dashboard/dashboard-page";
import { FinancePage } from "@/features/finance/finance-page";
import { MorePage } from "@/features/more/more-page";
import { PlayersPage } from "@/features/players/players-page";
import { PublicPage } from "@/features/public/public-page";
import { RoundsPage } from "@/features/rounds/rounds-page";
import { RoundDetailPage } from "@/features/rounds/round-detail-page";
import { SettingsPage } from "@/features/settings/settings-page";
import { StatisticsPage } from "@/features/statistics/statistics-page";
import { HistoryPage } from "@/features/history/history-page";

const router = createBrowserRouter(
  [
    { path: "/login", element: <LoginPage /> },
    { path: "/publico", element: <PublicPage /> },
    {
      element: <AdminGuard />,
      children: [
        {
          path: "/",
          element: <AppLayout />,
          children: [
            { index: true, element: <DashboardPage /> },
            { path: "rodada", element: <RoundsPage /> },
            { path: "rodada/:roundId", element: <RoundDetailPage /> },
            { path: "jogadores", element: <PlayersPage /> },
            { path: "estatisticas", element: <StatisticsPage /> },
            { path: "historico", element: <HistoryPage /> },
            { path: "mais", element: <MorePage /> },
            { path: "financeiro", element: <FinancePage /> },
            { path: "configuracoes", element: <SettingsPage /> },
          ],
        },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL },
);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
