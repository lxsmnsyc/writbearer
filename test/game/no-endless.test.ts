import { describe, expect, it } from 'vitest';
import { SAVE_VERSION, isSave } from '../../src/game/save';

// Endless mode is gone: a run is the story, and nothing reads the old flag.
describe('a save from before endless was removed', () => {
  it('is rejected when it holds the endless flag', () => {
    expect(isSave({ version: SAVE_VERSION, endless: true })).toBe(false);
  });

  it('loads as a story run when the flag is off or absent', () => {
    expect(isSave({ version: SAVE_VERSION, endless: false })).toBe(true);
    expect(isSave({ version: SAVE_VERSION })).toBe(true);
  });

  it('is rejected when its version is not the current one', () => {
    expect(isSave({ version: SAVE_VERSION - 1 })).toBe(false);
    expect(isSave(null)).toBe(false);
  });
});
