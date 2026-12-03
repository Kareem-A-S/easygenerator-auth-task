import { durationToMs } from '@shared/config/duration';

describe('durationToMs', () => {
  it.each([
    ['30s', 30_000],
    ['15m', 900_000],
    ['1h', 3_600_000],
    ['7d', 604_800_000],
  ])('%s → %i ms', (input, expected) => {
    expect(durationToMs(input)).toBe(expected);
  });

  it.each(['1', '1w', 'h', '', '1.5h', '-1h'])('rejects invalid duration %j', (input) => {
    expect(() => durationToMs(input)).toThrow('Invalid duration');
  });
});
