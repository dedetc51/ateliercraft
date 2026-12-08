import { describe, expect, it } from 'vitest';
import { displayMm } from './types';
describe('manufacturing dimension display', () => {
  it('preserves micrometre precision in French display', () => {
    expect(displayMm(18125)).toBe('18,125');
    expect(displayMm(1)).toBe('0,001');
    expect(displayMm(720000)).toBe('720');
  });
});
