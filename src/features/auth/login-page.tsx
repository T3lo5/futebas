import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Navigate, useLocation } from "react-router";
import { z } from "zod";
import { useAuth } from "@/lib/auth/auth-context";
import { cn } from "@/lib/utils/cn";

const loginSchema = z.object({
  email: z.string().email("Informe um e-mail válido."),
  password: z.string().min(1, "Informe a senha."),
});

type LoginValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { isAdmin, isLoading, signIn } = useAuth();
  const location = useLocation();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  if (!isLoading && isAdmin) {
    const state = location.state as { from?: string } | null;
    return <Navigate to={state?.from ?? "/"} replace />;
  }

  const onSubmit = async (values: LoginValues) => {
    setSubmitError(null);
    const result = await signIn(values.email, values.password);
    if (result.error) {
      setSubmitError(result.error);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md rounded-xl border bg-surface p-6 shadow-sm">
        <header className="mb-6 space-y-1">
          <p className="text-sm font-medium text-brand">Futebas</p>
          <h1 className="text-2xl font-semibold tracking-tight">Acesso administrativo</h1>
          <p className="text-sm text-muted">Entre com seu e-mail e senha de administrador.</p>
        </header>

        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="email">
              E-mail
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              className={cn(
                "w-full rounded-lg border bg-background px-3 py-2.5 text-sm",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                errors.email && "border-danger",
              )}
              {...register("email")}
            />
            {errors.email ? <p className="text-sm text-danger">{errors.email.message}</p> : null}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="password">
              Senha
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              className={cn(
                "w-full rounded-lg border bg-background px-3 py-2.5 text-sm",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                errors.password && "border-danger",
              )}
              {...register("password")}
            />
            {errors.password ? (
              <p className="text-sm text-danger">{errors.password.message}</p>
            ) : null}
          </div>

          {submitError ? (
            <div
              className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger"
              role="alert"
            >
              {submitError}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={isSubmitting}
            className={cn(
              "w-full rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white",
              "hover:bg-brand-strong disabled:opacity-60",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
            )}
          >
            {isSubmitting ? "Entrando..." : "Entrar"}
          </button>
        </form>

        <p className="mt-6 text-xs text-muted">
          Em ambiente local, use as credenciais de desenvolvimento criadas pelo seed.
        </p>
      </div>
    </div>
  );
}
