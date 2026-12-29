# Raptor BACsim v1.0.6

Scientific model: Lyle D. Burgoon, Ph.D., Raptor Pharm & Tox, Ltd.
Version date: 2026-12-29.

Static browser application. The supplied R methodology is implemented in JavaScript using stdlib-js random distributions and D3 graphics. There are no user-data network requests, no computational backend, and no identifying case information. The source package includes the investigator-supplied reference-case model inputs and summary statistics for software verification.

## Build and run

Use Node.js 20+ and npm. Run `npm ci`, `npm run build`, and serve the dist directory using a static web server. The worker executes the Monte Carlo computation locally in the browser. No R or Python is required for the deployed tool.

## Validation

- `npm test`: tests of unit conversion, gamma parameters, Watson model, deterministic propagation, reproducibility, sampled β moments, raw negative estimates, steady input and overlapping intervals, food-window boundaries, and invalid inputs.
- `python tests/independent_reference.py`: independent numerical reference (NumPy/SciPy); requires those packages, not used by the application. This uses the direct cumulative-dose R formula for independent comparison; in the synthetic default all output-time medians agreed within 0.001 g/dL. This comparison is of the implemented equations, not validation against real-world BAC.
- `Rscript tests/reference.R`: optional independent synthetic R comparison. R was not available in the development environment, so this script has not been executed.
- `tests/reference_case.test.mjs` (included in `npm test`): regression against investigator-supplied R results from an actual case, checked by the investigator using hand calculations in Excel. Compares the median and both 95% HDI bounds at 204 minutes (105 minutes of drinking + 99 minutes after drinking), with 10,000 simulations and seed 530727. The reference tolerance, specified by the investigator, is an absolute 0.005 g/dL for each statistic. All three pass. The reference-case test uses a 1-minute grid and 4-hour simulation horizon to include the exact target time; the screenshot used a 10-minute grid and showed 210 minutes. No new R or Excel run was performed for this release.

  | Statistic (g/dL) | R reference | JavaScript | Absolute error |
  |---|---:|---:|---:|
  | Median | 0.4289500 | 0.4303578 | 0.0014078 |
  | 95% HDI lower | 0.3358685 | 0.3366437 | 0.0007752 |
  | 95% HDI upper | 0.5371510 | 0.5322116 | 0.0049394 |

  This benchmark verifies agreement with the supplied R-model statistics for one scenario, not agreement with independently measured blood alcohol concentrations. The test fixture retains no case name or identifier.
- Primary-source parameter extraction and clinical/forensic empirical validation remain pending.

## Beverage labels

Default and newly added beverages use numbered labels. Adding a beverage avoids duplicate automatically generated labels; custom or imported labels are retained.

## Beverage volume units

US fluid ounces are the default for new beverages. Each row can also use mL. The conversion follows the supplied R formula: fl oz × ABV fraction × 29.5735 mL/fl oz × 0.789 g/mL. Unit changes convert the entered quantity rather than reinterpreting it. Legacy saved configurations lacking a volume unit are interpreted as mL.

## Scope

Read the Methods section in the interface for units, assumptions, input handling, and the food effect. Exactly as in the original R recurrence, each completed interval adds total ethanol divided by Wρ and subtracts β × interval duration with the appropriate unit conversion. For intermediate time points, each beverage is assumed to be ingested steadily and enter systemic circulation at that same constant rate throughout its interval. This approved assumption preserves the original R results at the end of drinking intervals and supports a continuous plotted trajectory. Overlapping rates add; no explicit absorption compartment or zero floor is used. Untruncated normal draws are retained; negative BAC outputs are mathematical extrapolations only. The same sampled parameters apply across intervals. Seeds and distributions are reproducible within JavaScript, but R uses a different random generator. The food ratio is derived from AUC distributions, not a directly observed fraction of dose absorbed. The optional four-hour food window is a modeling assumption. Its ratio is not constrained to 0–1. This user-approved optional toggle scales the ethanol ingested within the food window using the constant-rate assumption.
For scientific research and education only, not an instrument to establish driving fitness, serving decisions, medical decisions, or legal conclusions.

Source is provided for review and reproduction; no open-source license has been selected by the owner. Third-party dependencies retain their own licenses.
