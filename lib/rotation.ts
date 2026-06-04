export function getBookAssignments(playerIds: string[], step: number): Record<string, string> {
  const n = playerIds.length;
  const assignments: Record<string, string> = {};
  playerIds.forEach((playerId, playerIndex) => {
    const bookIndex = (playerIndex - step + n) % n;
    assignments[playerId] = playerIds[bookIndex];
  });
  return assignments;
}

export function getMyBookId(playerIds: string[], step: number, playerId: string): string {
  return getBookAssignments(playerIds, step)[playerId] ?? playerIds[0];
}
