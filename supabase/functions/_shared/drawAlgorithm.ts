export interface AssignmentPair {
  giverId: string;
  receiverId: string;
}

export type SecureRandomIntFn = (maxExclusive: number) => number;

export function defaultSecureRandomInt(maxExclusive: number): number {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new Error('maxExclusive must be a positive integer');
  }
  const array = new Uint32Array(1);
  const maxUint32 = 0xffffffff;
  const limit = maxUint32 - (maxUint32 % maxExclusive);
  let value = 0;
  do {
    crypto.getRandomValues(array);
    value = array[0];
  } while (value >= limit);
  return value % maxExclusive;
}

function shuffleWithCrypto<T>(items: T[], randomInt: SecureRandomIntFn): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function isValidDerangementWithoutMutualPairs(
  participantIds: string[],
  receiverByGiver: Map<string, string>
): boolean {
  if (participantIds.length < 3) return false;
  if (receiverByGiver.size !== participantIds.length) return false;

  const seenReceivers = new Set<string>();

  for (const giverId of participantIds) {
    const receiverId = receiverByGiver.get(giverId);
    if (!receiverId) return false;

    // 1. Nadie puede regalarse a sí mismo
    if (receiverId === giverId) return false;

    // 2. Nadie puede ser asignado a más de un participante (biyección)
    if (seenReceivers.has(receiverId)) return false;
    seenReceivers.add(receiverId);

    // 3. No se permiten intercambios mutuos (A -> B y B -> A)
    const reverseReceiver = receiverByGiver.get(receiverId);
    if (reverseReceiver === giverId) return false;
  }

  return seenReceivers.size === participantIds.length;
}

function solveBacktracking(
  givers: string[],
  remainingReceivers: string[],
  currentMap: Map<string, string>,
  randomInt: SecureRandomIntFn
): Map<string, string> | null {
  if (givers.length === 0) {
    return currentMap;
  }

  const [currentGiver, ...restGivers] = givers;
  const candidates = shuffleWithCrypto(remainingReceivers, randomInt);

  for (const candidateReceiver of candidates) {
    if (candidateReceiver === currentGiver) continue;

    // Evitar intercambio mutuo inmediato si candidateReceiver ya fue procesado como giver
    const reverseTarget = currentMap.get(candidateReceiver);
    if (reverseTarget === currentGiver) continue;

    // Evitar cerrar un ciclo de longitud 2 cuando todos los nodos de un par ya están emparejados
    const nextMap = new Map(currentMap);
    nextMap.set(currentGiver, candidateReceiver);

    const nextRemaining = remainingReceivers.filter((id) => id !== candidateReceiver);
    const solved = solveBacktracking(restGivers, nextRemaining, nextMap, randomInt);
    if (solved) {
      return solved;
    }
  }

  return null;
}

export function generateDrawAssignments(
  participantIds: string[],
  maxAttempts = 200,
  randomInt: SecureRandomIntFn = defaultSecureRandomInt
): AssignmentPair[] {
  const uniqueIds = Array.from(new Set(participantIds));
  if (uniqueIds.length !== participantIds.length) {
    throw new Error('Duplicate participant IDs are not allowed');
  }
  if (uniqueIds.length < 3) {
    throw new Error('At least 3 participants are required to run a draw');
  }

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const shuffledReceivers = shuffleWithCrypto(uniqueIds, randomInt);
    const candidateMap = new Map<string, string>();
    for (let i = 0; i < uniqueIds.length; i++) {
      candidateMap.set(uniqueIds[i], shuffledReceivers[i]);
    }

    if (isValidDerangementWithoutMutualPairs(uniqueIds, candidateMap)) {
      return uniqueIds.map((giverId) => ({
        giverId,
        receiverId: candidateMap.get(giverId)!,
      }));
    }
  }

  const orderedGivers = shuffleWithCrypto(uniqueIds, randomInt);
  const solvedMap = solveBacktracking(orderedGivers, uniqueIds, new Map(), randomInt);

  if (!solvedMap || !isValidDerangementWithoutMutualPairs(uniqueIds, solvedMap)) {
    throw new Error('Failed to generate a valid Secret Santa assignment');
  }

  return uniqueIds.map((giverId) => ({
    giverId,
    receiverId: solvedMap.get(giverId)!,
  }));
}
