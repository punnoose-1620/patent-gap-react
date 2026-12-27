export function isNestedInfringement(match) {
  return Boolean(match.case_id)
    && Array.isArray(match.infringements) && match.infringements.length > 0
    && !(Array.isArray(match.similar_claims) && match.similar_claims.length > 0);
}

function matchId(match) {
  return isNestedInfringement(match)
    ? match.case_id
    : match.product_id || match.entry_id || match.patent || match.case_id;
}

export function uniqueInfringements(matches) {
  if (!Array.isArray(matches)) return [];
  const seen = new Set();
  return matches.filter((match) => {
    if (!match || typeof match !== 'object') return false;
    const id = matchId(match);
    if (!id || id === 'N/A') return true;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

export function getDashboardMatchCount(patent) {
  for (const value of [patent.matchCount, patent.match_count]) {
    if (typeof value !== 'number' && typeof value !== 'string') continue;
    const count = Number(value);
    if (Number.isInteger(count) && count > 0) return count;
  }
  return uniqueInfringements(patent.infringements).length;
}
