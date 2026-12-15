import { describe, expect, it } from 'vitest';
import {
  generateDrawAssignments,
  isValidDerangementWithoutMutualPairs,
} from '../../supabase/functions/_shared/drawAlgorithm';

describe('Algoritmo de sorteo de Amigo Invisible', () => {
  it('rechaza grupos con menos de 3 participantes', () => {
    expect(() => generateDrawAssignments(['a', 'b'])).toThrow();
    expect(() => generateDrawAssignments(['a'])).toThrow();
    expect(() => generateDrawAssignments([])).toThrow();
  });

  it('genera asignaciones válidas sin autorregalos ni intercambios mutuos para 3 a 25 participantes', () => {
    for (let size = 3; size <= 25; size++) {
      const ids = Array.from({ length: size }, (_, i) => `p-${i + 1}`);
      for (let run = 0; run < 15; run++) {
        const pairs = generateDrawAssignments(ids);
        expect(pairs).toHaveLength(size);

        const map = new Map<string, string>();
        for (const pair of pairs) {
          map.set(pair.giverId, pair.receiverId);
        }

        expect(isValidDerangementWithoutMutualPairs(ids, map)).toBe(true);
      }
    }
  });

  it('detecta intercambios mutuos (A -> B y B -> A) como inválidos', () => {
    const ids = ['a', 'b', 'c', 'd'];
    const invalidMap = new Map<string, string>([
      ['a', 'b'],
      ['b', 'a'],
      ['c', 'd'],
      ['d', 'c'],
    ]);
    expect(isValidDerangementWithoutMutualPairs(ids, invalidMap)).toBe(false);
  });

  it('detecta autorregalos (A -> A) como inválidos', () => {
    const ids = ['a', 'b', 'c'];
    const selfMap = new Map<string, string>([
      ['a', 'a'],
      ['b', 'c'],
      ['c', 'b'],
    ]);
    expect(isValidDerangementWithoutMutualPairs(ids, selfMap)).toBe(false);
  });
});
