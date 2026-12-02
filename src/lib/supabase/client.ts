import { getEnv } from "@/lib/validation/env";

export type SupabaseClientConfig = {
  url: string;
  anonKey: string;
};

export function getSupabaseConfig(): SupabaseClientConfig {
  const env = getEnv();
  return {
    url: env.VITE_SUPABASE_URL,
    anonKey: env.VITE_SUPABASE_ANON_KEY,
  };
}

// TODO(Fase 1): criar cliente Supabase com createClient(getSupabaseConfig()).
// Mantido fora da UI para preservar separação de infraestrutura.
