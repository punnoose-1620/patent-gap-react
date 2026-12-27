import assert from 'node:assert/strict';
import test from 'node:test';
import { getDashboardMatchCount, uniqueInfringements } from '../src/utils/infringementMatches.js';

test('a positive count from either API field takes precedence', () => {
  const infringements = [{ entry_id: 'P1' }, { entry_id: 'P2' }];
  assert.equal(getDashboardMatchCount({ matchCount: 6, match_count: 7, infringements }), 6);
  assert.equal(getDashboardMatchCount({ matchCount: '0', match_count: '7', infringements }), 7);
});

test('zero or missing counts use the same unique findings as the detail page', () => {
  const nested = { case_id: 'N1', entry_id: 'ignored', infringements: [{}] };
  const hybrid = { case_id: 'N1', entry_id: 'P1', infringements: [{}], similar_claims: [{}] };
  const product = { product_id: 'A1', entry_id: 'ignored' };
  const noId = { title: 'Untitled match' };
  const legacy = { patent: 'old-number' };
  const findings = [nested, hybrid, product, noId, noId, legacy];
  const infringements = [...findings, { ...nested }, { ...product }, { ...hybrid }, { ...legacy }];
  assert.deepEqual(uniqueInfringements(infringements), findings);
  assert.equal(getDashboardMatchCount({ matchCount: 0, infringements }), findings.length);
  assert.equal(getDashboardMatchCount({ infringements }), findings.length);
});

test('an absent or empty findings list still gives zero when there is no count', () => {
  assert.equal(getDashboardMatchCount({}), 0);
  assert.equal(getDashboardMatchCount({ match_count: 0, infringements: [] }), 0);
});
