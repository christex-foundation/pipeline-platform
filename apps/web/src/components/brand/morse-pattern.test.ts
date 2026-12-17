import { describe, expect, it } from 'vitest';
import { morseMarks } from './morse-pattern';

describe('morseMarks egg', () => {
  it('sends the hero egg whole and lit in its row', () => {
    // The landing hero's field (app/(site)/page.tsx).
    const egg = { text: 'SAIDU', row: 7, col: 34 };
    const row = morseMarks(60, 26, 3, 0.55, undefined, egg).filter((m) => m.y === 7 * 24 + 12);
    const lit = row.filter((m) => m.lit && m.x >= egg.col * 24);
    // SAIDU = ... .- .. -.. ..- : read the first 13 lit marks after the column as dots (short) and dashes (long).
    const code = lit
      .slice(0, 13)
      .map((m) => (m.w < 20 ? '.' : '-'))
      .join('');
    expect(code).toBe('....-..-....-');
    // Nothing before the egg column is lit (an earlier bug lit the start of the row).
    expect(row.filter((m) => m.lit)).toHaveLength(lit.length);
  });

  it('leaves the field unchanged without an egg', () => {
    expect(morseMarks(20, 6, 3, 0.55)).toEqual(morseMarks(20, 6, 3, 0.55, undefined, undefined));
  });
});
