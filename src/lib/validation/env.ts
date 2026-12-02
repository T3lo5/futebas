import { z } from "zod";

const envSchema = z.object({
  VITE_SUPABASE_URL: z.string().url(),
  VITE_SUPABASE_ANON_KEY: z.string().min(1),
  VITE_APP_URL: z.string().url().optional(),
});

export type AppEnv = z.infer<typeof envSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cachedEnv) return cachedEnv;

  const raw = import.meta.env as Record<string, unknown>;
  const parsed = envSchema.safeParse({
    ...raw,
    VITE_SUPABASE_ANON_KEY:
      raw.VITE_SUPABASE_ANON_KEY ?? raw.VITE_SUPABASE_PUBLISHABLE_KEY,
  });
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Configuração de ambiente inválida: ${issues}`);
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}
