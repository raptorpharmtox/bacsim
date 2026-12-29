// Regression test against investigator-supplied, hand-checked R reference outputs.
// Reference supplied by Lyle D. Burgoon on 2026-12-29; no case identifiers retained.
// R: median(bac_0115_0254hr * 100 / 1000), and HDInterval::hdi on the same draws.
// These are modeled BAC statistics, not observed blood measurements.
import assert from 'node:assert/strict';
import {example, run, watson} from '../src/model.mjs';

const reference = Object.freeze({
  timeMinutes: 105 + 99,
  median: 0.42895,
  lower: 0.3358685,
  upper: 0.5371510,
  tolerance: 0.005, // absolute g/dL; specified by investigator
  credMass: 0.95,
});

// Screenshot configuration: 10,000 draws, seed 530727, female Watson equation,
// no food adjustment, all six beverages consumed steadily over 105 minutes.
// Use a four-hour horizon and one-minute grid to evaluate exactly at t = 204 min.
// The screenshot used a 24-hour horizon, 10-minute grid and displayed t = 210 min.
const config = {
  ...example,
  sex: 'female',
  age: 18,
  height: 170.18,
  weight: 90.7185,
  betaMean: 19,
  betaSd: 5,
  iterations: 10000,
  seed: 530727,
  hours: 4,
  step: 1,
  food: false,
  events: [[24,35],[0.75,40],[0.75,40],[0.75,40],[0.75,40],[0.75,15]]
    .map(([volume,abv],i) => ({
      name: 'Beverage ' + (i+1),
      start: 0,
      duration: 105,
      volume,
      volumeUnit: 'fl_oz',
      abv,
    })),
};

const result = run(config);
assert.ok(Math.abs(watson(config).mean - 38.4664241) < 1e-9, 'Female Watson TBW');
assert.ok(Math.abs(result.totalGrams - 226.62653619375) < 1e-9, 'Total grams ethanol');
const point = result.points.find(p => p.t === reference.timeMinutes);
assert.ok(point, 'Exact reference time must be present, without interpolation');

const comparisons = ['median','lower','upper'].map(statistic => {
  const expected = reference[statistic];
  const actual = point[statistic];
  const absoluteError = Math.abs(actual - expected);
  return {statistic, expected, actual, absoluteError, tolerance: reference.tolerance};
});
console.log('Investigator-verified R reference case: t = 204 min; 10,000 draws; seed 530727');
console.table(comparisons);
for (const {statistic, expected, actual, absoluteError, tolerance} of comparisons) {
  assert.ok(absoluteError <= tolerance,
    `${statistic}: JS ${actual}, R ${expected}, absolute error ${absoluteError} exceeds ${tolerance} g/dL`);
}
console.log('PASS: reference-case median and both 95% HDI bounds within 0.005 g/dL of supplied R results.');
