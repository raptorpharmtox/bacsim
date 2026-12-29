[![DOI](https://zenodo.org/badge/github/1517077196.svg)](https://doi.org/10.5281/zenodo.25767556)

DOI: https://doi.org/10.5281/zenodo.25767556

# Raptor BACsim v1.0.6

Scientific model: Raptor Pharm & Tox, Ltd.
Version date: 2026-12-29.

Raptor BACsim is a web-hosted blood alcohol concentration (BAC) calculator, that uses Monte Carlo methods to propogate uncertainty through the entire model to calculate a person's BAC after a drinking scenario with biological uncertainty.

The method is implemented in JavaScript using stdlib-js random distributions and D3 graphics. There are no user-data network requests, no computational backend, and no identifying case information. 

# Hosted Version

If you'd like to use Raptor BACsim, please see [Raptor BACsim](https://raptorpharmtox.com/bacsim/).

## Build and run

Use Node.js 20+ and npm. Run `npm ci`, `npm run build`, and serve the dist directory using a static web server. The worker executes the Monte Carlo computation locally in the browser. No R or Python is required for the deployed tool.

## Validation

- `npm test`: tests of unit conversion, gamma parameters, Watson model, deterministic propagation, reproducibility, sampled β moments, raw negative estimates, steady input and overlapping intervals, food-window boundaries, and invalid inputs.
- `python tests/independent_reference.py`: independent numerical reference (NumPy/SciPy); requires those packages, not used by the application. This uses the direct cumulative-dose R formula for independent comparison; in the synthetic default all output-time medians agreed within 0.001 g/dL. This comparison is of the implemented equations, not validation against real-world BAC.
- `Rscript tests/reference.R`: optional independent synthetic R comparison.
- `tests/reference_case.test.mjs` (included in `npm test`): regression against Raptor-supplied R results from a composited case, checked/verified by Raptor using hand calculations in Excel.


# Other Info

This is NOT open source software -- it is source available. Read the LICENSE file to ensure your use is compliant with our licensing conditions.
