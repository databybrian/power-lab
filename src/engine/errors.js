export class PowerLabError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'PowerLabError';
    this.code = code; // 'DOMAIN_ERROR' | 'NON_CONVERGENCE' | 'INVARIANT_ERROR'
    this.details = details;
  }
}

export function assertFinitePositive(value, name) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new PowerLabError('DOMAIN_ERROR', `${name} must be a finite positive number.`, { name, value });
  }
}

export function assertProbabilityOpen01(value, name) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0 || value >= 1) {
    throw new PowerLabError('DOMAIN_ERROR', `${name} must be strictly between 0 and 1.`, { name, value });
  }
}

export function assertProbabilityClosed01(value, name) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1) {
    throw new PowerLabError('DOMAIN_ERROR', `${name} must be in [0, 1].`, { name, value });
  }
}

export function assertAlternative(alternative) {
  if (alternative !== 'two-sided' && alternative !== 'one-sided') {
    throw new PowerLabError(
      'DOMAIN_ERROR',
      `alternative must be "two-sided" or "one-sided".`,
      { alternative }
    );
  }
}

export function assertPowerAboveAlpha(power, alpha) {
  assertProbabilityOpen01(power, 'power');
  assertProbabilityOpen01(alpha, 'alpha');
  if (power <= alpha) {
    throw new PowerLabError(
      'DOMAIN_ERROR',
      'Target power must be greater than alpha; choose a target power above the Type I error rate.',
      { power, alpha }
    );
  }
}
