import { PLAYER_POSITIONS, type PlayerPosition } from "@/domain/players/types";
import type { DrawInput } from "./types";

const VALID_POSITIONS = new Set<string>(PLAYER_POSITIONS);

export function isValidPosition(value: string): value is PlayerPosition {
  return VALID_POSITIONS.has(value);
}

export function validateDrawInput(input: DrawInput): void {
  const { config, players, seed, algorithmVersion, maxIterations, lockedAssignments } = input;

  if (!Array.isArray(config.teams) || config.teams.length < 2) {
    throw new Error("Configuração inválida: número de equipes deve ser entre 2 e 12.");
  }
  if (config.teams.length > 12) {
    throw new Error("Configuração inválida: número de equipes deve ser entre 2 e 12.");
  }
  if (
    !Number.isInteger(config.maxTeamSizeDifference) ||
    config.maxTeamSizeDifference < 0 ||
    config.maxTeamSizeDifference > 3
  ) {
    throw new Error("Configuração inválida: diferença máxima entre equipes deve ser 0, 1, 2 ou 3.");
  }

  const teams = config.teams;
  for (let i = 0; i < teams.length; i += 1) {
    const team = teams[i];
    if (!team || typeof team.name !== "string" || team.name.trim().length === 0) {
      throw new Error(`Configuração inválida: time ${i + 1} precisa de nome.`);
    }
    if (team.name.trim().length > 40) {
      throw new Error(`Configuração inválida: nome do time ${i + 1} muito longo (máx 40).`);
    }
    if (!Number.isInteger(team.targetSize) || team.targetSize < 0 || team.targetSize > 11) {
      throw new Error(`Configuração inválida: tamanho do time ${i + 1} deve ser entre 0 e 11.`);
    }
  }

  if (!seed || typeof seed !== "string") {
    throw new Error("Configuração inválida: seed é obrigatória.");
  }
  if (algorithmVersion !== undefined && typeof algorithmVersion !== "string") {
    throw new Error("Configuração inválida: algorithmVersion inválida.");
  }
  if (
    maxIterations !== undefined &&
    (!Number.isInteger(maxIterations) || maxIterations < 1 || maxIterations > 50_000)
  ) {
    throw new Error("Configuração inválida: maxIterations deve estar entre 1 e 50000.");
  }

  if (!Array.isArray(players)) {
    throw new Error("Configuração inválida: players deve ser um array.");
  }

  const playerIds = new Set<string>();
  for (const player of players) {
    if (!player || typeof player.id !== "string" || player.id.trim() === "") {
      throw new Error("Configuração inválida: jogador sem id válido.");
    }
    if (playerIds.has(player.id)) {
      throw new Error(`Configuração inválida: jogador duplicado (${player.id}).`);
    }
    playerIds.add(player.id);

    if (typeof player.name !== "string" || player.name.trim() === "") {
      throw new Error(`Configuração inválida: jogador ${player.id} sem nome.`);
    }
    if (!isValidPosition(player.primaryPosition)) {
      throw new Error(
        `Configuração inválida: jogador ${player.id} com posição principal inválida.`,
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

    if (typeof player.skillRating !== "number" || !Number.isInteger(player.skillRating)) {
      throw new Error(
        `Configuração inválida: skillRating do jogador ${player.id} deve ser inteiro.`,
      );
    }
    if (player.skillRating < 1 || player.skillRating > 5) {
      throw new Error(
        `Configuração inválida: skillRating do jogador ${player.id} deve estar entre 1 e 5.`,
      );
    }
    if (typeof player.isGoalkeeper !== "boolean") {
      throw new Error(
        `Configuração inválida: isGoalkeeper do jogador ${player.id} deve ser booleano.`,
      );
    }
  }

  if (lockedAssignments !== undefined) {
    if (!Array.isArray(lockedAssignments)) {
      throw new Error("Configuração inválida: lockedAssignments deve ser um array.");
    }

    const totalCapacity = teams.reduce((acc, t) => acc + t.targetSize, 0);
    if (lockedAssignments.length > totalCapacity) {
      throw new Error(
        "Configuração inválida: mais jogadores travados do que vagas totais disponíveis.",
      );
    }

    const lockedPlayerIds = new Set<string>();
    for (const lock of lockedAssignments) {
      if (!lock || typeof lock.playerId !== "string" || lock.playerId.trim() === "") {
        throw new Error("Configuração inválida: lockedAssignment deve ter playerId válido.");
      }
      if (lockedPlayerIds.has(lock.playerId)) {
        throw new Error(
          `Configuração inválida: jogador travado mais de uma vez (${lock.playerId}).`,
        );
      }
      lockedPlayerIds.add(lock.playerId);
    }
    // Unknown player/team/capacity conflicts become warnings during generation.
  }
}
