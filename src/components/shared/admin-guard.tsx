import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "@/lib/auth/auth-context";
import { LoadingState } from "@/components/shared/page-state";

export function AdminGuard() {
  const { isLoading, isAdmin } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6">
        <LoadingState description="Verificando acesso administrativo." />
      </div>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}
