import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type Resolver } from "react-hook-form";
import {
  PLAYER_POSITIONS,
  PLAYER_POSITION_LABELS,
  type Player,
  type PlayerPosition,
} from "@/domain/players/types";
import { playerInputSchema, type PlayerInputSchema } from "@/domain/players/validation";
import { cn } from "@/lib/utils/cn";

type PlayerFormProps = {
  initialPlayer?: Player | null;
  onSubmit: (values: PlayerInputSchema) => Promise<void>;
  onCancel: () => void;
  isSubmitting: boolean;
  submitError?: string | null;
  submitLabel?: string;
};

const defaultValues: PlayerInputSchema = {
  name: "",
  nickname: "",
  primaryPosition: "meia",
  secondaryPositions: [],
  skillRating: 3,
  isGoalkeeper: false,
  isActive: true,
  notes: "",
};

function toFormValues(player: Player): PlayerInputSchema {
  return {
    name: player.name,
    nickname: player.nickname ?? "",
    primaryPosition: player.primaryPosition,
    secondaryPositions: player.secondaryPositions,
    skillRating: player.skillRating,
    isGoalkeeper: player.isGoalkeeper,
    isActive: player.isActive,
    notes: player.notes ?? "",
  };
}

export function PlayerForm({
  initialPlayer,
  onSubmit,
  onCancel,
  isSubmitting,
  submitError,
  submitLabel,
}: PlayerFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<PlayerInputSchema>({
    resolver: zodResolver(playerInputSchema) as Resolver<PlayerInputSchema>,
    defaultValues: initialPlayer ? toFormValues(initialPlayer) : defaultValues,
  });

  const primaryPosition = watch("primaryPosition");
  const secondaryPositions = watch("secondaryPositions");

  const toggleSecondary = (position: PlayerPosition) => {
    const current = secondaryPositions ?? [];
    if (current.includes(position)) {
      setValue(
        "secondaryPositions",
        current.filter((p) => p !== position),
        { shouldValidate: true },
      );
    } else {
      setValue("secondaryPositions", [...current, position], { shouldValidate: true });
    }
  };

  return (
    <form className="space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <label className="text-sm font-medium" htmlFor="name">
            Nome *
          </label>
          <input
            id="name"
            className={cn(
              "w-full rounded-lg border bg-background px-3 py-2.5 text-sm",
              errors.name && "border-danger",
            )}
            {...register("name")}
          />
          {errors.name ? <p className="text-sm text-danger">{errors.name.message}</p> : null}
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="nickname">
            Apelido
          </label>
          <input
            id="nickname"
            className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
            {...register("nickname")}
          />
          {errors.nickname ? (
            <p className="text-sm text-danger">{errors.nickname.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="skillRating">
            Nota técnica (1-5) *
          </label>
          <input
            id="skillRating"
            type="number"
            min={1}
            max={5}
            step={1}
            className={cn(
              "w-full rounded-lg border bg-background px-3 py-2.5 text-sm",
              errors.skillRating && "border-danger",
            )}
            {...register("skillRating")}
          />
          {errors.skillRating ? (
            <p className="text-sm text-danger">{errors.skillRating.message}</p>
          ) : null}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium" htmlFor="primaryPosition">
          Posição principal *
        </label>
        <select
          id="primaryPosition"
          className={cn(
            "w-full rounded-lg border bg-background px-3 py-2.5 text-sm",
            errors.primaryPosition && "border-danger",
          )}
          {...register("primaryPosition")}
        >
          {PLAYER_POSITIONS.map((pos) => (
            <option key={pos} value={pos}>
              {PLAYER_POSITION_LABELS[pos]}
            </option>
          ))}
        </select>
        {errors.primaryPosition ? (
          <p className="text-sm text-danger">{errors.primaryPosition.message}</p>
        ) : null}
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Posições secundárias</legend>
        <div className="flex flex-wrap gap-2">
          {PLAYER_POSITIONS.map((pos) => {
            const checked = secondaryPositions?.includes(pos) ?? false;
            const disabled = pos === primaryPosition;
            return (
              <label
                key={pos}
                className={cn(
                  "inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 py-2 text-sm",
                  checked && "border-brand bg-brand/5 text-brand",
                  disabled && "opacity-40",
                )}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={disabled}
                  onChange={() => toggleSecondary(pos)}
                />
                {PLAYER_POSITION_LABELS[pos]}
              </label>
            );
          })}
        </div>
        {errors.secondaryPositions ? (
          <p className="text-sm text-danger">{errors.secondaryPositions.message}</p>
        ) : null}
      </fieldset>

      <div className="flex flex-wrap gap-4">
        <label className="inline-flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" {...register("isGoalkeeper")} />
          Goleiro
        </label>
        <label className="inline-flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" {...register("isActive")} />
          Ativo
        </label>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium" htmlFor="notes">
          Observações administrativas
        </label>
        <textarea
          id="notes"
          rows={3}
          className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
          {...register("notes")}
        />
        {errors.notes ? <p className="text-sm text-danger">{errors.notes.message}</p> : null}
      </div>

      {submitError ? (
        <div
          className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger"
          role="alert"
        >
          {submitError}
        </div>
      ) : null}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border px-4 py-2.5 text-sm font-medium hover:bg-background"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-strong disabled:opacity-60"
        >
          {isSubmitting ? "Salvando..." : submitLabel ?? (initialPlayer ? "Salvar alterações" : "Cadastrar jogador")}
        </button>
      </div>
    </form>
  );
}
