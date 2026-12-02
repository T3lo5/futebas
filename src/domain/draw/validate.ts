import { PLAYER_POSITIONS, type PlayerPosition } from "@/domain/players/types";
import type { DrawInput } from "./types";

const VALID_POSITIONS = new Set<string>(PLAYER_POSITIONS);

export function isValidPosition(value: string): value is PlayerPosition {
  return VALID_POSITIONS.has(value);
}

export function validateDrawInput(input: DrawInput): void {
  const { config, players, seed, algorithmVersion, maxIterations, lockedAssignments } = input;

  if (!input.roundId || typeof input.roundId !== "string") {
    throw new Error("Configuração inválida: roundId é obrigatório.");
  }

  if (typeof seed !== "string" || seed.length === 0) {
    throw new Error("Configuração inválida: seed é obrigatória.");
  }

  if (typeof algorithmVersion !== "string" || algorithmVersion.length === 0) {
    throw new Error("Configuração inválida: algorithmVersion é obrigatória.");
  }

  if (!config || typeof config !== "object") {
    throw new Error("Configuração inválida: config é obrigatória.");
  }

  if (!Number.isInteger(config.teamCount) || config.teamCount <= 0) {
    throw new Error("Configuração inválida: teamCount deve ser um inteiro maior que 0.");
  }

  if (!Number.isInteger(config.playersPerTeam) || config.playersPerTeam <= 0) {
    throw new Error("Configuração inválida: playersPerTeam deve ser um inteiro maior que 0.");
  }

  if (!Number.isInteger(config.maxTeamSizeDifference) || config.maxTeamSizeDifference < 0) {
    throw new Error(
      "Configuração inválida: maxTeamSizeDifference deve ser um inteiro maior ou igual a 0.",
    );
  }

  if (maxIterations !== undefined) {
    if (!Number.isInteger(maxIterations) || maxIterations < 0) {
      throw new Error("Configuração inválida: maxIterations deve ser um inteiro >= 0.");
    }
  }

  if (!Array.isArray(players)) {
    throw new Error("Configuração inválida: players deve ser um array.");
  }

  const playerIds = new Set<string>();
  for (const player of players) {
    if (!player || typeof player.id !== "string" || player.id.length === 0) {
      throw new Error("Configuração inválida: todo jogador deve ter id válido.");
    }
    if (playerIds.has(player.id)) {
      throw new Error(`Configuração inválida: jogador duplicado no input (${player.id}).`);
    }
    playerIds.add(player.id);

    if (typeof player.name !== "string" || player.name.trim().length === 0) {
      throw new Error(`Configuração inválida: jogador ${player.id} deve ter nome.`);
    }

    if (!Number.isInteger(player.skillRating) || player.skillRating < 1 || player.skillRating > 5) {
      throw new Error(
        `Configuração inválida: jogador ${player.id} deve ter skillRating inteiro entre 1 e 5.`,
      );
    }

    if (!isValidPosition(player.primaryPosition)) {
      throw new Error(
        `Configuração inválida: jogador ${player.id} tem posição principal inválida.`,
      );
    }

    if (!Array.isArray(player.secondaryPositions)) {
      throw new Error(
        `Configuração inválida: jogador ${player.id} deve ter secondaryPositions como array.`,
      );
    }

    const seenSecondary = new Set<string>();
    for (const pos of player.secondaryPositions) {
      if (!isValidPosition(pos)) {
        throw new Error(
          `Configuração inválida: jogador ${player.id} tem posição secundária inválida.`,
        );
      }
      if (pos === player.primaryPosition) {
        throw new Error(
          `Configuração inválida: jogador ${player.id} tem posição secundária igual à principal.`,
        );
      }
      if (seenSecondary.has(pos)) {
        throw new Error(
          `Configuração inválida: jogador ${player.id} tem posições secundárias duplicadas.`,
        );
      }
      seenSecondary.add(pos);
    }

    if (typeof player.isGoalkeeper !== "boolean") {
      throw new Error(
        `Configuração inválida: jogador ${player.id} deve ter isGoalkeeper booleano.`,
      );
    }
  }

  if (lockedAssignments !== undefined) {
    if (!Array.isArray(lockedAssignments)) {
      throw new Error("Configuração inválida: lockedAssignments deve ser um array.");
    }

    const totalCapacity = config.teamCount * config.playersPerTeam;
    if (lockedAssignments.length > totalCapacity) {
      throw new Error(
        "Configuração inválida: mais jogadores travados do que vagas totais disponíveis.",
      );
    }

    const lockedPlayerIds = new Set<string>();
    const lockedPerTeam = Array.from({ length: config.teamCount }, () => 0);

    for (const lock of lockedAssignments) {
      if (!lock || typeof lock.playerId !== "string") {
        throw new Error("Configuração inválida: lockedAssignment deve ter playerId válido.");
      }
      if (!Number.isInteger(lock.teamIndex)) {
        throw new Error(
          `Configuração inválida: lockedAssignment de ${lock.playerId} deve ter teamIndex inteiro.`,
        );
      }
      if (lock.teamIndex < 0 || lock.teamIndex >= config.teamCount) {
        throw new Error(
          `Configuração inválida: lockedAssignment de ${lock.playerId} aponta para equipe inexistente (${lock.teamIndex}).`,
        );
      }
      if (lockedPlayerIds.has(lock.playerId)) {
        throw new Error(
          `Configuração inválida: jogador ${lock.playerId} está travado mais de uma vez.`,
        );
      }
      lockedPlayerIds.add(lock.playerId);

      const teamLocked = lockedPerTeam[lock.teamIndex] ?? 0;
      if (teamLocked + 1 > config.playersPerTeam) {
        throw new Error(
          `Configuração inválida: equipe ${lock.teamIndex} tem mais jogadores travados do que a capacidade (${config.playersPerTeam}).`,
        );
      }
      lockedPerTeam[lock.teamIndex] = teamLocked + 1;
    }
  }
}
