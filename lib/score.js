export function scoreFindings(findings, related = []) {
  const warnings = findings.filter((f) => f.state === 'warning');
  let score = warnings.reduce((sum, f) => sum + (f.weight || 0), 0);

  const linkedHigh = related.some((r) => r.level === 'high');
  if (linkedHigh) score += 2;
  score = Math.min(30, score);

  let level;
  if (score >= 8) level = 'high';
  else if (score >= 4) level = 'caution';
  else if (score >= 1) level = 'low';
  else level = 'clear';

  const verified = findings.filter((f) => f.state === 'verified').length;
  const unknown = findings.filter((f) => f.state === 'could_not_check').length;

  return { score, level, counts: { verified, warnings: warnings.length, unknown } };
}

export const LEVEL_COPY = {
  high: {
    label: 'High risk signals',
    tone: 'risk',
    summary:
      'Several warning signs line up here. Do not pay or share documents until every item below is cleared through the company’s official channels.',
  },
  caution: {
    label: 'Caution advised',
    tone: 'caution',
    summary:
      'Some warning signs need clearing before you respond. Confirm each one through the company’s own website or placement cell.',
  },
  low: {
    label: 'Mostly clear, one thing to check',
    tone: 'low',
    summary:
      'Little in this submission looks wrong, but one detail is worth confirming before you reply.',
  },
  clear: {
    label: 'No warning signals found',
    tone: 'clear',
    summary:
      'Nothing in the checks run here looked wrong. That is not proof the offer is genuine: confirm the recruiter and the role through the company’s official channels.',
  },
  insufficient: {
    label: 'Not enough to check',
    tone: 'unknown',
    summary:
      'There was too little detail to assess this offer. Add the recruiter’s email, the offer letter or the website and run it again.',
  },
};
