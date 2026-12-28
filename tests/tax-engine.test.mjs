import test from 'node:test';
import assert from 'node:assert/strict';
import {calculate, defaults, dependantCredit, reverseSalary, taxBreakdown} from '../src/app/tax-engine.ts';
const close = (actual,expected,tolerance=.011)=>assert.ok(Math.abs(actual-expected)<tolerance, `${actual} != ${expected}`);
const sum = (rows)=>rows.reduce((n,s)=>n+s.tax,0);
test('2027 official fortnightly thresholds, continuity and both residencies',()=>{
  for(const [pay,res,non] of [[0,0,0],[770,0,169.4],[1270,125,294.4],[2693,623.05,792.45],[9615,3391.85,3561.25],[10000,3553.55,3722.95]]) {
    close(sum(taxBreakdown(pay,'resident','fortnightly')),res);
    close(sum(taxBreakdown(pay,'nonResident','fortnightly')),non);
  }
});
test('annual thresholds and K358k package',()=>{
  for(const [gross,tax] of [[20000,0],[33000,3250],[70000,16200],[250000,88200],[358000,133560]]) {
    close(calculate({...defaults,basis:'annual',amount:gross}).annualTax,tax);
  }
  const r=calculate({...defaults,basis:'annual',amount:358000,employerSuper:10});
  close(r.annualNet,224440);close(r.totalPackage,393800);close(r.employerContribution,35800);
  const payroll=calculate({...defaults,amount:358000,employerSuper:10});
  close(payroll.annualTax,133552.4,.2);
});
test('employer super independent, employee super is post-tax',()=>{
  const base=calculate({...defaults,amount:180000});
  const both=calculate({...defaults,amount:180000,employeeSuper:6,employerSuper:8.4});
  close(both.annualTax,base.annualTax);close(both.annualNet,base.annualNet-10800);close(both.employerContribution,15120);
  const incl=calculate({...defaults,amount:195120,employerSuper:8.4,packageIncludesEmployer:true});
  close(incl.baseSalary,180000);close(incl.totalPackage,195120);
});
test('dependant credit caps and residency/declaration',()=>{
  close(dependantCredit(100,1,'resident',true,'annual'),15);
  close(dependantCredit(100000,3,'resident',true,'annual'),1050);
  close(dependantCredit(100000,3,'nonResident',true,'annual'),0);
  close(dependantCredit(100000,3,'resident',false,'annual'),0);
  close(calculate({...defaults,amount:1000,period:'fortnightly',declaration:false,dependants:3}).annualTax,10920);
});
test('salary period and FX equivalence',()=>{
  const a=calculate({...defaults,amount:180000});
  const b=calculate({...defaults,amount:15000,period:'monthly'});
  const c=calculate({...defaults,amount:60000,fx:3});
  close(a.annualNet,b.annualNet);close(b.annualNet,c.annualNet);
});
test('taxable and exempt benefits, base super, deductions',()=>{
  const r=calculate({...defaults,amount:180000,employeeSuper:6,taxableCash:10000,taxableNonCash:5000,exemptCash:2000,deductions:3000});
  close(r.baseSalary,180000);close(r.taxableIncome,195000);close(r.employeeContribution,10800);
  close(r.annualNet,192000-r.annualTax-10800-3000);
});
test('reverse calculation reaches target and rejects invalid input',()=>{
  const s={...defaults,employeeSuper:6,employerSuper:8.4};
  const required=reverseSalary(20000,s);
  assert.ok(required>0); assert.ok(calculate({...s,amount:required}).monthlyNet>=20000-1e-8);
  assert.equal(calculate({...defaults,amount:-1}),null);
  assert.equal(calculate({...defaults,fx:0}),null);
  assert.equal(calculate({...defaults,employeeSuper:101}),null);
  assert.equal(reverseSalary(1000,{...defaults,employeeSuper:60}),null);
});
