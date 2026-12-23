import test from 'node:test';
import assert from 'node:assert/strict';
import { datasetWithFixes, reconcile, summary, fixes } from '../integrity.mjs';
import { evaluate, forecast, components, DAYS } from '../model.mjs';

test('order lab finds four specific anomalies in eight fictional orders', () => {
  const rows = reconcile(datasetWithFixes(new Set()));
  assert.equal(rows.length, 8);
  assert.equal(summary(rows).flagged, 4);
  const byId = Object.fromEntries(rows.map(row => [row.order.id, row.issues.map(issue => issue.type)]));
  assert.deepEqual(byId['SO-1042'], ['Invoice quantity mismatch']);
  assert.deepEqual(byId['SO-1043'], ['Different product code']);
  assert.deepEqual(byId['SO-1044'], ['Shipment not confirmed']);
  assert.deepEqual(byId['SO-1046'], ['Possible duplicate invoice']);
});
test('a simulated correction clears only its own sample order', () => {
  for (const id of Object.keys(fixes)) {
    const rows = reconcile(datasetWithFixes(new Set([id])));
    assert.equal(rows.find(row => row.order.id === id).issues.length, 0);
    assert.equal(summary(rows).flagged, 3);
  }
});
test('all four corrections clear flags without mutating the original samples', () => {
  assert.equal(summary(reconcile(datasetWithFixes(new Set(Object.keys(fixes))))).flagged, 0);
  assert.equal(summary(reconcile(datasetWithFixes(new Set()))).flagged, 4);
});
test('inventory forecast preserves quantity balance and never has negative available stock', () => {
  for (const c of components) {
    for (const demand of [-20, 0, 30, 80]) {
      for (const delay of [0, 5, 10]) {
        const a = forecast(c, demand, delay);
        const b = forecast(c, demand, delay, true);
        assert.equal(a.days.length, DAYS + 1);
        assert.equal(a.filled + a.missed, a.demand * DAYS);
        assert.ok(a.days.every(day => day.stock >= 0));
        assert.ok(b.missed <= a.missed);
      }
    }
  }
});
test('combined stress increases shortages, and expediting a receipt mitigates some impact', () => {
  const original = evaluate();
  const stress = evaluate(30, 5);
  const fixed = evaluate(30, 5, new Set(['EL-104']));
  assert.ok(stress.value > original.value);
  assert.ok(fixed.value < stress.value);
  assert.equal(stress.filled + stress.units, stress.demand);
});
