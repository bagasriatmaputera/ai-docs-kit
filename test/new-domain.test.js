import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { check } from '../src/commands/check.js';
import { init } from '../src/commands/init.js';
import { newDomain } from '../src/commands/new-domain.js';
import { silent, tempProject } from './helpers.js';

const read = (dir, path) => readFileSync(join(dir, path), 'utf8');

test('new-domain creates the guide and routing rows in order', async (t) => {
  const dir = tempProject(t);
  await init({ dir, yes: true, preset: 'node', name: 'demo' }, silent);

  newDomain('purchase-order', { dir, title: 'Purchase Order', route: '/po' }, silent);
  newDomain('billing', { dir }, silent);

  const guide = read(dir, 'docs/ai/domains/purchase-order.md');
  assert.ok(guide.startsWith('# Purchase Order (`/po`)\n'));
  assert.doesNotMatch(guide, /Copy this file to/);
  assert.match(guide, /^Last verified: YYYY-MM-DD\.$/m);

  const router = read(dir, 'docs/ai/00-start-here.md');
  assert.doesNotMatch(router, /no domain guides yet/);
  const domains = router.slice(router.indexOf('### Domains'), router.indexOf('### Topics'));
  assert.match(domains, /`\.\n\n- Purchase Order, `\/po`: `docs\/ai\/domains\/purchase-order\.md`\.\n- Billing, `\/billing`: `docs\/ai\/domains\/billing\.md`\.\n\n$/);

  // The new guide is unverified until an agent studies the module; that is the only finding.
  const problems = check({ dir }, silent).problems.map((problem) => `${problem.rule} ${problem.file}`);
  assert.deepEqual(problems.sort(), ['last-verified docs/ai/domains/billing.md', 'last-verified docs/ai/domains/purchase-order.md']);

  assert.throws(() => newDomain('billing', { dir }, silent), /already exists/);
  assert.throws(() => newDomain('Bad_Slug', { dir }, silent), /Usage/);
});

test('new-domain prints the row when the router has no Domains section', async (t) => {
  const dir = tempProject(t);
  await init({ dir, yes: true, preset: 'node', name: 'demo' }, silent);
  writeFileSync(join(dir, 'docs/ai/00-start-here.md'), '# Router\n\n- custom layout\n');

  const result = newDomain('orders', { dir, route: '' }, silent);
  assert.equal(result.routed, false);
  assert.equal(result.row, '- Orders: `docs/ai/domains/orders.md`.');
  assert.equal(read(dir, 'docs/ai/00-start-here.md'), '# Router\n\n- custom layout\n');
  assert.ok(read(dir, 'docs/ai/domains/orders.md').startsWith('# Orders\n'));
});
