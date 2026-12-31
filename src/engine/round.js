// Round up to whole units without counting floating-point noise (50 * 1.1 is 55, not 56).
export const ceilSafe = (x) => Math.ceil(x * (1 - 1e-12));
