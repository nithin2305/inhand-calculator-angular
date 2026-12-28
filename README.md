# PNG Salary & Tax Calculator 2027

A client-side PNG salary, tax and total compensation planner with 2027 rules only, including gross-to-net, reverse salary, offer comparison and savings/remittance modes.

[Live calculator](https://nithin2305.github.io/inhand-calculator-angular/)

## Features

- Annual, monthly and fortnightly salary input; PGK, AUD, USD, INR, GBP, EUR and PHP.
- 2027 resident/non-resident withholding; employment declaration and eligible dependants.
- Independent employee/employer super contribution percentages; cash base or package inclusive of employer super.
- Annual taxable cash, taxable non-cash values, confirmed exempt cash, and other net deductions.
- Reverse salary, offer comparison, budget/remittance estimator and biweekly payday calendar.
- CSV (opens in Excel) and print-to-PDF, local saved scenarios, explicitly shared calculation URLs, dark mode, mobile layout.
- Offline app shell after successful initial online load. Cached FX rates show their source timestamp; manual input rate or PGK mode is available when offline.
- No registration and no backend salary transmission.

## Run and test

Requires a supported Node.js version listed in package.json (CI uses Node 24).

```sh
npm ci
npm test
npm start
npm run build -- --base-href /inhand-calculator-angular/
```

GitHub Actions validates pull requests, and builds and publishes the Angular output to the gh-pages branch on main. Confirm Settings > Pages is configured to deploy from the root of gh-pages. There is no Jekyll deployment workflow.

## Calculation assumptions

- Default is regular fortnightly withholding, using the statutory 2027 fortnightly rates (0/22%, 25%, 35%, 40%, 42%) and boundaries K770, K1,270, K2,693, K9,615. Calculations use marginal slices equivalent to the published minus factors; final tax is rounded to cents per pay. Annual and average monthly amounts are projected using 26 equal pays.
- Annual estimate mode uses K20,000, K33,000, K70,000, K250,000 bands. It can differ from fortnightly withholding because of statutory thresholds and rounding.
- No employment declaration: 42% withholding, no dependant credits. Resident eligible credits approximate the annual percentages and caps allocated over 26 equal pays (first 15% capped K450; second/third 10% capped K300 each, combined 35% and K1,050).
- Super uses base salary only, not bonus or commission. Eligible PNG citizen preset 6% employee (post-tax) plus 8.4% employer; expatriate default is 0%/0%. Employer super is not take-home.
- Taxable cash and non-cash benefit inputs require employer-confirmed PGK values. Non-cash benefits affect tax but not net cash. The tool does not determine whether a specific allowance is exempt or its statutory valuation. One-off bonus or irregular pay is averaged; actual payroll may differ.
- Reverse calculation uses binary search under selected assumptions. Offer comparison shares period, currency, residency, declaration, basis, dependants, package treatment and other deductions.
- Currency conversion uses PGK-based daily reference rates, not bank quotes; user markup and charges are estimates.
- A payday calendar projects every 14 days based on the date entered; actual number of paydays may be 26 or 27, independently of the equal-pay salary projection.

## Sources

- [IRC: New Salary and Wages Tax Rates from 1 January 2027](https://irc.gov.pg/news/public-notices/new-salary-and-wages-tax-rates-from-1-january-2027)
- [Ramco: 2027 annual/fortnightly minus factors and dependant credit summary](https://www.ramco.com/payce/payroll-compliance-papua-new-guinea)
- [PwC: PNG dependant credits and eligibility](https://taxsummaries.pwc.com/papua-new-guinea/individual/other-tax-credits-and-incentives)
- [Nambawan Super: employee and employer contributions](https://nambawansuper.com.pg/what-is-super/employees-contribution)
- [ExchangeRate-API](https://www.exchangerate-api.com/)

Planning estimates only. Validate with your payroll team and IRC before using as a statutory payroll system.

## Privacy and contributions

No automatic storage of salary inputs or URL mirroring. Save locally and share only when you explicitly choose to. Share links contain salary data; only distribute them to intended recipients. FX data and theme are cached. Saved scenarios can be removed.

Issues and pull requests are welcome. Include reproducible expected results and official sources for rule changes. Run tests and build before opening a PR. Please do not submit real salary, identity, or payroll details in issues.
