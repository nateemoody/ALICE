import { useState, useEffect, useCallback } from "react";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from "recharts";

/* ═══════════════════════════════════════════════════════════════
   INDUSTRY DATA
   ═══════════════════════════════════════════════════════════════ */
const INDUSTRIES = {
  "Manufacturing":      { turnover: 19, medianWage: 48000, cohorts: ["trades","mid-career","pre-retire"], physicalRisk: true, shiftWork: true, seasonal: false, alicePercent: 35, topChallenges: ["recruitment","burnout","aging"], benefitWeights: {2:1.3,4:1.2,10:1.5,13:1.3,20:1.5,22:1.3} },
  "Healthcare":         { turnover: 33, medianWage: 38000, cohorts: ["healthcare-workers","parents","new-mainers"], physicalRisk: true, shiftWork: true, seasonal: false, alicePercent: 60, topChallenges: ["burnout","turnover","recruitment"], benefitWeights: {3:1.3,7:1.3,10:1.4,15:1.5,19:1.3,22:1.5} },
  "Hospitality/Tourism":{ turnover: 75, medianWage: 32000, cohorts: ["young-hourly","seasonal","new-mainers"], physicalRisk: false, shiftWork: true, seasonal: true, alicePercent: 75, topChallenges: ["turnover","financial-stress","transport"], benefitWeights: {14:1.5,16:1.5,15:1.4,12:1.3,11:1.2,21:1.3,22:1.2} },
  "Retail":             { turnover: 60, medianWage: 30000, cohorts: ["young-hourly","parents","seasonal"], physicalRisk: false, shiftWork: true, seasonal: true, alicePercent: 70, topChallenges: ["turnover","financial-stress","childcare"], benefitWeights: {14:1.4,16:1.5,6:1.3,15:1.4,9:1.3,22:1.2} },
  "Construction/Trades":{ turnover: 22, medianWage: 52000, cohorts: ["trades","mid-career"], physicalRisk: true, shiftWork: false, seasonal: true, alicePercent: 30, topChallenges: ["recruitment","transport","compliance"], benefitWeights: {10:1.5,2:1.3,13:1.4,14:1.3,20:1.4,22:1.3} },
  "Nonprofit/Education":{ turnover: 19, medianWage: 40000, cohorts: ["healthcare-workers","young-pro","parents"], physicalRisk: false, shiftWork: false, seasonal: false, alicePercent: 45, topChallenges: ["recruitment","student-debt","financial-stress"], benefitWeights: {3:1.5,13:1.5,15:1.3,8:1.2,21:1.3,22:1.2} },
  "Professional Services":{ turnover: 15, medianWage: 62000, cohorts: ["young-pro","mid-career","remote"], physicalRisk: false, shiftWork: false, seasonal: false, alicePercent: 15, topChallenges: ["recruitment","tax","student-debt"], benefitWeights: {2:1.3,4:1.4,13:1.3,15:1.3,22:1.1} },
  "Technology":         { turnover: 13, medianWage: 75000, cohorts: ["young-pro","mid-career","remote"], physicalRisk: false, shiftWork: false, seasonal: false, alicePercent: 10, topChallenges: ["recruitment","tax","student-debt"], benefitWeights: {2:1.4,4:1.4,13:1.5,15:1.3,22:1.2} },
  "Other":              { turnover: 20, medianWage: 42000, cohorts: ["young-hourly","mid-career","parents"], physicalRisk: false, shiftWork: false, seasonal: false, alicePercent: 40, topChallenges: ["turnover","financial-stress"], benefitWeights: {} },
};

/* ═══════════════════════════════════════════════════════════════
   BENEFITS DATA (with cost modeling)
   ═══════════════════════════════════════════════════════════════ */
const B = [
  { id:23,n:"Adoption Assistance", cat:"Family & Caregiving", cx:"Low", cL:0,cH:500, fixed:false, fL:0,fH:0, fm:0, ev:1000, starter:false, maine:false, irc:"IRC 137", desc:"Up to $17,280 in employer-paid adoption expenses excluded from income. Low real cost (few claims per year) with a strong family-friendly cultural signal.", ai:3, roi:"Low cost for most employers. High cultural impact." },
  { id:19,n:"Back-up / Sick-Child Care", cat:"Family & Caregiving", cx:"Medium", cL:200,cH:500, fixed:false, fL:0,fH:0, fm:0, ev:1500, starter:false, maine:false, irc:"IRC 162", desc:"Temporary childcare when regular arrangements fall through. Employer subsidizes a set number of days per year. Directly prevents the absent day that leads to the written warning.", ai:5, roi:"One avoided absence = $200-$400 saved." },
  { id:14,n:"Commuter Benefits", cat:"Health & Wellness", cx:"Low", cL:0,cH:0, fixed:true, fL:300,fH:600, fm:150, ev:1500, starter:false, maine:false, irc:"IRC 132(f)", desc:"Employees pay for transit passes and parking with pre-tax dollars, up to $325/month. Zero employer cost beyond administration. Both you and the employee save FICA on every dollar.", ai:5, roi:"Zero employer contribution. FICA savings cover admin cost." },
  { id:6, n:"Dependent Care FSA", cat:"Family & Caregiving", cx:"Low", cL:500,cH:1200, fixed:false, fL:0,fH:0, fm:300, ev:2500, starter:false, maine:false, irc:"IRC 129", desc:"Pre-tax savings for childcare and dependent care up to $7,500/yr (2026+). An employer seed contribution makes this accessible for working parents who otherwise can't afford to set money aside.", ai:5, roi:"Higher 2026 limit = more savings for working parents. Reduces childcare-related absenteeism." },
  { id:22,n:"Employee Assistance Program (EAP)", cat:"Health & Wellness", cx:"Low", cL:12,cH:60, fixed:false, fL:0,fH:0, fm:0, ev:800, starter:false, maine:false, irc:"IRC 105/106", desc:"Confidential counseling and referral services: mental health, substance use, financial stress, legal questions, family issues. 3-8 sessions per issue at no cost to the employee.", ai:5, roi:"$1-$5/EE/mo. Every $1 spent returns $3-$10 in reduced absenteeism." },
  { id:16,n:"Emergency Savings & Payroll Loans", cat:"Education & Financial Wellness", cx:"Medium", cL:0,cH:100, fixed:false, fL:0,fH:0, fm:0, ev:1000, starter:false, maine:false, irc:"N/A", desc:"Interest-free emergency loans ($250-$2,500) repaid via payroll deduction. No credit check. Prevents employees from turning to payday lenders or abandoning their job over a $500 crisis.", ai:5, roi:"Prevents $500 crisis from becoming $7,500 turnover event." },
  { id:15,n:"Financial Coaching", cat:"Education & Financial Wellness", cx:"Low", cL:50,cH:200, fixed:false, fL:0,fH:0, fm:0, ev:500, starter:false, maine:false, irc:"IRC 162", desc:"One-on-one coaching for budgeting, debt management, credit building, and benefits navigation. Addresses the root cause of financial stress for ALICE workers.", ai:5, roi:"IDEXX: $3,800 avg debt reduction per participant." },
  { id:2, n:"401(k) Retirement Plan", cat:"Retirement", cx:"Medium", cL:600,cH:2400, fixed:false, fL:0,fH:0, fm:250, ev:3000, starter:true, maine:false, irc:"IRC 401(k)", desc:"Employees save pre-tax with optional employer match. Safe Harbor design eliminates annual testing. Auto-enrollment required for new plans under SECURE 2.0.", ai:4, roi:"3% nonelective on $40K = $1,200/EE. Builds $100K+ over a career." },
  { id:3, n:"403(b) Retirement Plan", cat:"Retirement", cx:"Medium", cL:500,cH:2000, fixed:false, fL:0,fH:0, fm:250, ev:3000, starter:false, maine:false, irc:"IRC 403(b)", desc:"Retirement plan for nonprofits, schools, and hospitals. Same contribution limits as 401(k) plus a 15-year service catch-up provision.", ai:4, roi:"Equivalent retirement vehicle for tax-exempt employers." },
  { id:7, n:"Group Health Insurance", cat:"Health & Wellness", cx:"High", cL:5400,cH:10200, fixed:false, fL:0,fH:0, fm:0, ev:8000, starter:false, maine:"Community Health Options", irc:"IRC 162", desc:"Medical coverage for employees and dependents. Required for employers with 50+ FTEs under the ACA. Premiums are deductible and excluded from employee income.", ai:3, roi:"Largest cost but highest perceived value. The benefit employees rank #1." },
  { id:9, n:"Group Term Life Insurance ($50K)", cat:"Income Protection", cx:"Low", cL:36,cH:96, fixed:false, fL:0,fH:0, fm:0, ev:600, starter:true, maine:false, irc:"IRC 79", desc:"Employer-paid life insurance up to $50,000, tax-free to the employee. At $3-$8 per employee per month, this is the highest-ROI benefit available.", ai:5, roi:"$3-$8/mo buys enormous goodwill and peace of mind for families." },
  { id:4, n:"Health Savings Account (HSA)", cat:"Health & Wellness", cx:"Medium", cL:500,cH:1500, fixed:false, fL:0,fH:0, fm:200, ev:2500, starter:false, maine:false, irc:"IRC 223", desc:"Triple tax advantage: tax-free going in, growing, and coming out for medical expenses. Requires a high-deductible health plan. An employer seed contribution ($500-$1,000) offsets the deductible barrier for lower-wage employees.", ai:5, roi:"$500 seed + FICA savings often nets positive for employer." },
  { id:5, n:"Healthcare FSA", cat:"Health & Wellness", cx:"Low", cL:48,cH:72, fixed:false, fL:0,fH:0, fm:150, ev:500, starter:false, maine:false, irc:"IRC 125", desc:"Employees set aside pre-tax dollars for medical expenses not covered by insurance: copays, prescriptions, dental, vision. $3,300 limit with $640 carryover.", ai:3, roi:"Moderate FICA savings. Easy add-on to any Section 125 plan." },
  { id:24,n:"Maine Disability Plan Tax Credit", cat:"Maine Programs", cx:"Low", cL:0,cH:0, fixed:true, fL:0,fH:0, fm:0, ev:0, starter:false, maine:"TAX CREDIT", irc:"36 M.R.S.", desc:"State tax credit for employers providing STD or LTD coverage. Rewards the disability protection you're already offering, on top of the federal deduction.", ai:3, roi:"Direct state tax credit stacked on federal deductions.", isIncentive:true, requires:[10] },
  { id:12,n:"Maine Earned Paid Leave", cat:"Maine Programs", cx:"Low", cL:0,cH:0, fixed:false, fL:0,fH:0, fm:0, ev:800, starter:false, maine:"MANDATE", irc:"Maine statute", desc:"Employers with 10+ employees must provide paid leave accruing at 1 hour per 40 hours worked, up to 40 hours/year. Employees may use it for any reason.", ai:4, roi:"Mandatory for 10+ EE. Track accrual through payroll.", epl:true },
  { id:20,n:"Maine ETIF Hiring Credit", cat:"Maine Programs", cx:"Medium", cL:0,cH:0, fixed:true, fL:0,fH:0, fm:0, ev:0, starter:false, maine:"INCENTIVE", irc:"Maine statute", desc:"30-80% refund of state income tax withholdings on net new hires for up to 10 years. Requires above-county-average wages, group health, and a retirement plan.", ai:3, roi:"Significant cash back for growing employers. Stacks with Dirigo.", isIncentive:true },
  { id:11,n:"Maine Paid Family & Medical Leave", cat:"Maine Programs", cx:"Medium", cL:0,cH:0, fixed:false, fL:0,fH:0, fm:0, ev:2000, starter:true, maine:"MANDATE", irc:"Maine statute", desc:"Mandatory for all employers. 0.5% premium split between employer and employee. Provides up to 12 weeks of paid leave for family and medical reasons. Benefits begin May 1, 2026.", ai:5, roi:"Non-optional. Premium deductible as excise tax.", pfml:true },
  { id:27,n:"Maine Retirement Mandate (MERIT)", cat:"Maine Programs", cx:"Low", cL:0,cH:0, fixed:true, fL:0,fH:0, fm:0, ev:1500, starter:false, maine:"MANDATE", irc:"Maine statute (2021)", desc:"Employers with 5+ employees must offer a retirement plan or enroll in MERIT, Maine's state-facilitated Roth IRA. MERIT has no employer cost but limits employees to $7,000/yr with no employer match. A 401(k) or SIMPLE IRA is a stronger solution.", ai:5, roi:"MERIT is the floor, not the ceiling. A real retirement plan gives employees 3x the savings capacity and employer match as a recruitment tool.", merit:true },
  { id:26,n:"Maine Wellness Programs Credit", cat:"Maine Programs", cx:"Low", cL:0,cH:0, fixed:true, fL:0,fH:0, fm:0, ev:0, starter:false, maine:"TAX CREDIT (20 or fewer EEs)", irc:"36 M.R.S.", desc:"State tax credit for small employers (20 or fewer employees) who invest in wellness programs like EAP, financial coaching, or health screenings.", ai:4, roi:"Small employers get a tax credit for wellness programs they should be offering anyway.", isIncentive:true, maxEE:20, requires:[15,22] },
  { id:1, n:"Pre-Tax Benefits Plan (Section 125)", cat:"Health & Wellness", cx:"Low", cL:0,cH:0, fixed:true, fL:500,fH:1500, fm:300, ev:1500, starter:true, maine:false, irc:"IRC 125", desc:"The legal foundation for all pre-tax payroll deductions. Without this plan document, health premiums, FSA, and HSA contributions are all post-tax, costing you and your employees unnecessary FICA.", ai:5, roi:"FICA savings typically exceed admin cost by 10x+.", existingSpendFICA:true },
  { id:8, n:"QSEHRA", cat:"Health & Wellness", cx:"Low", cL:1200,cH:3600, fixed:false, fL:0,fH:0, fm:0, ev:3000, starter:false, maine:false, irc:"IRC 9831(d)", desc:"Health reimbursement for small employers (under 50 FTEs) who don't offer group health. You set a fixed monthly reimbursement amount and employees use it for individual insurance and medical expenses.", ai:4, roi:"You control the spend. No minimum participation. Simple to administer." },
  { id:28,n:"SECURE 2.0 Emergency Savings Account", cat:"Education & Financial Wellness", cx:"Low", cL:0,cH:50, fixed:false, fL:0,fH:0, fm:0, ev:600, starter:false, maine:false, irc:"IRC 801-802 (SECURE 2.0 Sec. 127)", desc:"Employers with a 401(k) or 403(b) can offer a linked Roth emergency savings account. Employees are auto-enrolled at up to 3% of pay, capped at $2,500. Withdrawals are tax- and penalty-free. Once the cap is hit, contributions flow into the retirement plan. Designed specifically for ALICE workers who need liquid savings before they can commit to retirement.", ai:5, roi:"Eliminates the #1 barrier to retirement plan participation: 'I can't lock up money I might need.' Builds both emergency and retirement savings simultaneously." },
  { id:29,n:"SECURE 2.0 Student Loan Matching", cat:"Retirement", cx:"Low", cL:0,cH:0, fixed:false, fL:0,fH:0, fm:0, ev:2000, starter:false, maine:false, irc:"IRC 401(m) (SECURE 2.0 Sec. 110)", desc:"Employers can treat an employee's student loan payments as elective deferrals for purposes of the employer match. An employee repaying $300/month in student loans receives the same employer 401(k) match as if they had deferred $300/month. No additional employer cost if you already match. Prevents young workers from missing years of employer match while paying off debt.", ai:5, roi:"Zero incremental cost if you already offer a match. Dramatically increases retirement plan participation among workers under 35 with student debt." },
  { id:10,n:"Short & Long-Term Disability", cat:"Income Protection", cx:"Low", cL:60,cH:180, fixed:false, fL:0,fH:0, fm:0, ev:1200, starter:false, maine:"Unum HQ Portland", irc:"IRC 105", desc:"Income replacement when an employee can't work due to illness or injury. Best structure: employer pays short-term (taxable benefits), employee pays long-term post-tax (tax-free benefits when needed). Coordinate with Maine PFML.", ai:4, roi:"Prevents income collapse from injury/illness." },
  { id:21,n:"SIMPLE IRA", cat:"Retirement", cx:"Low", cL:200,cH:800, fixed:false, fL:0,fH:0, fm:150, ev:2000, starter:false, maine:false, irc:"IRC 408(p)", desc:"Retirement plan for employers with 100 or fewer employees. No annual testing, no Form 5500, immediate vesting. Employer matches 1-3% or contributes 2% for all. Good stepping stone to 401(k).", ai:4, roi:"Lowest admin retirement plan. $16,500 deferral limit (2025)." },
  { id:13,n:"Tuition & Student Loan Assistance", cat:"Education & Financial Wellness", cx:"Low", cL:1000,cH:5250, fixed:false, fL:0,fH:0, fm:200, ev:5250, starter:false, maine:"Pairs with SLRTC", irc:"IRC 127", desc:"Up to $5,250/yr tax-free for tuition or student loan repayment (permanently extended). The strongest under-35 recruitment tool available. In Maine, employees also get a $2,500/yr state tax credit on their own loan payments.", ai:4, roi:"$5,250 tax-free = ~$8,200 taxable raise equivalent. Now permanent law." },
];

const COHORTS = [
  { id:"young-pro", name:"Young Professionals", age:"22-30", icon:"\u{1F393}", desc:"Student debt, early career", topBids:[13,29,2,4,15,14,22], strategy:"Lead with student loan matching (SECURE 2.0) + Section 127 repayment. Auto-enrolled retirement with employer match counted against their loan payments. EAP addresses early-career stress.", evMult:1.3 },
  { id:"young-hourly", name:"Young Hourly Workers", age:"18-28", icon:"\u26A1", desc:"Entry-level, transportation barriers", topBids:[28,14,16,15,11,12,22], strategy:"Emergency savings account (SECURE 2.0) is the gateway. Pre-tax commuter, emergency payroll loans, financial literacy. EAP provides confidential support. Skip complex elections.", evMult:1.5 },
  { id:"parents", name:"Working Parents", age:"25-45", icon:"\u{1F476}", desc:"Childcare costs, work-life balance", topBids:[6,11,19,9,7,22,23], strategy:"DCFSA now up to $7,500/yr (2026+). Employer seed is the unlock. Back-up care prevents absenteeism. EAP for family counseling.", evMult:1.4 },
  { id:"mid-career", name:"Mid-Career", age:"35-50", icon:"\u{1F4CA}", desc:"Tax optimization, mortgage", topBids:[2,4,5,13,15,10,22], strategy:"Shift from 'can I afford benefits' to 'how do I optimize.' HSA as investment vehicle. Healthcare FSA for predictable medical expenses. Financial coaching for tax strategy. EAP for life transitions.", evMult:1.0 },
  { id:"pre-retire", name:"Pre-Retirees", age:"50-65", icon:"\u{1F3D6}", desc:"Catch-up savings, caregiving", topBids:[2,4,10,11,15,22], strategy:"Maximize catch-up contributions. Financial coaching on Social Security and Medicare. EAP for elder care stress.", evMult:0.9 },
  { id:"trades", name:"Skilled Trades", age:"Any", icon:"\u{1F527}", desc:"Physical work, injury risk", topBids:[10,4,2,13,22], strategy:"Income protection is existential. Split-funded STD/LTD + auto-enrolled 401(k). EAP for substance use and injury recovery.", evMult:1.2 },
  { id:"healthcare-workers", name:"Healthcare Workers", age:"Any", icon:"\u{1F3E5}", desc:"Burnout, modest pay", topBids:[7,2,15,10,11,22], strategy:"Income-tiered premiums. Nonelective retirement. EAP is critical for compassion fatigue and burnout.", evMult:1.3 },
  { id:"new-mainers", name:"New Mainers", age:"Any", icon:"\u{1F30D}", desc:"Language, credential barriers", topBids:[8,13,15,14,12,22], strategy:"Multilingual in-person enrollment. QSEHRA flexibility. Sec 127 for English training. EAP with interpreter services.", evMult:1.4 },
  { id:"seasonal", name:"Seasonal Workers", age:"Any", icon:"\u{1F30A}", desc:"Income volatility, 3-9 months", topBids:[12,16,28,15,14,11,21], strategy:"Earned Paid Leave accrues from day one. Emergency savings (PLESA) bridges income gaps. SIMPLE IRA for seasonal employers (lower admin). Income advance bridges off-season.", evMult:1.5 },
  { id:"remote", name:"Remote/Hybrid", age:"Any", icon:"\u{1F4BB}", desc:"Knowledge workers, rural ME", topBids:[2,4,13,15,16,22], strategy:"HSA + HDHP best value. Virtual EAP essential for isolation. Financial coaching and emergency savings for rural workers.", evMult:0.9 },
];

const CHALLENGES = [
  { id:"turnover", label:"High turnover", icon:"\u{1F504}", bids:[16,28,9,15,2,22,19] },
  { id:"student-debt", label:"Student loans", icon:"\u{1F393}", bids:[13,29] },
  { id:"childcare", label:"Childcare instability", icon:"\u{1F476}", bids:[6,19,12] },
  { id:"transport", label:"Transportation", icon:"\u{1F697}", bids:[14] },
  { id:"financial-stress", label:"Financial stress", icon:"\u{1F4B0}", bids:[15,16,28,1,4] },
  { id:"burnout", label:"Burnout", icon:"\u{1F9E0}", bids:[22,10,19,15] },
  { id:"recruitment", label:"Hard to recruit", icon:"\u{1F4E2}", bids:[13,29,2,4,9] },
  { id:"language", label:"Language barriers", icon:"\u{1F310}", bids:[22,15] },
  { id:"low-util", label:"Low utilization", icon:"\u2753", bids:[15,1,22] },
  { id:"tax", label:"Tax savings", icon:"\u{1F4C9}", bids:[4,1,2,14] },
  { id:"aging", label:"Aging workforce", icon:"\u{1F474}", bids:[2,4,10,9] },
  { id:"compliance", label:"Compliance", icon:"\u2696\uFE0F", bids:[11,12,27,1] },
];

const NON_TAX_FAQ = [
  { name:"Wellness Stipends / Gym Memberships", status:"Generally taxable", note:"Not excludable under current IRC unless structured as an on-premises athletic facility (IRC 132(j)(4)). Most employers report as taxable income. Typical range: $50-$150/month." },
  { name:"Employee Discount Programs", status:"Partially excludable", note:"IRC 132(c): qualified employee discounts up to 20% on services or gross profit percentage on goods are excludable. Perks platforms (PerkSpot, Abenity) aggregate third-party discounts at no employer cost." },
  { name:"Pet Insurance", status:"Taxable", note:"Not a qualified benefit under IRC. Growing in popularity as voluntary benefit. Employer can facilitate payroll deduction but premiums are post-tax. Vendors: Nationwide, ASPCA, Pets Best." },
  { name:"Identity Theft Protection", status:"Taxable (with exceptions)", note:"Generally taxable income unless provided after a data breach (then excludable per IRS Announcement 2015-22). Vendors: LifeLock, Aura, Identity Guard." },
  { name:"Critical Illness / Accident / Hospital Indemnity", status:"Varies", note:"If employee-paid with post-tax dollars, benefits are received tax-free. If employer-paid, benefits are taxable. Typically offered as voluntary (employee-paid) products through carriers like Aflac, Unum, Colonial Life." },
  { name:"Sabbatical / Extended Leave", status:"Taxable if paid", note:"Paid sabbaticals are taxable wages. Unpaid sabbaticals have no tax impact but the employer bears the cost of temporary replacement. Growing trend in professional services and tech." },
  { name:"Meal Subsidies / Cafeteria", status:"Partially excludable", note:"De minimis meals (occasional, not regular) are excludable under IRC 132. Regular meal subsidies are 50% deductible to employer (post-TCJA). On-premises cafeteria operated at a loss may qualify." },
  { name:"Relocation Assistance", status:"Taxable since TCJA", note:"Prior to 2018, qualified moving expenses were excludable. TCJA suspended the exclusion through 2025 (except for active military). All relocation payments are now taxable income to the employee." },
  { name:"Paid Parental Leave (beyond PFML)", status:"Taxable wages", note:"Employer-funded paid parental leave above the Maine PFML benefit is taxable wages to the employee and deductible to the employer. Many employers offer 2-6 weeks of supplemental pay at 100% to fill the gap between PFML's partial wage replacement and full salary. Federal IRC 45S credit may apply (12.5-25% of wages paid during leave). Strong recruitment differentiator." },
  { name:"Flexible/Remote Work Stipends", status:"Generally taxable", note:"Home office stipends, internet reimbursements, and coworking space allowances are generally taxable unless they qualify as working condition fringe benefits (IRC 132(d), meaning the employee could have deducted them as unreimbursed business expenses pre-TCJA). Equipment provided and owned by the employer remains non-taxable. An accountable plan for documented business expenses can create a non-taxable reimbursement pathway." },
  { name:"Professional Development / Conference Budgets", status:"Excludable if job-related", note:"Employer-paid training, conferences, books, and professional memberships are excludable as working condition fringe benefits under IRC 132(d) if job-related. The test: would the expense have been deductible by the employee as a business expense? If yes, the employer payment is excludable. If the education qualifies the employee for a new trade or profession, it fails this test and becomes taxable. Most on-the-job professional development qualifies. Typical range: $1,000-$5,000/EE/year." },
];

/* ═══════════════════════════════════════════════════════════════
   CALCULATION ENGINE
   ═══════════════════════════════════════════════════════════════ */
function calcCost(b, hc, mi, t) {
  if (b.pfml) return Math.round(mi * (hc >= 15 ? 0.005 : 0) * hc); // Employers <15 EEs exempt from employer share
  if (b.epl) return Math.round(mi / 2080 * 40 * hc * 0.3);
  if (b.fixed) return Math.round(b.fL + (b.fH - b.fL) * t);
  return Math.round((b.cL + (b.cH - b.cL) * t) * hc);
}
function calcFICA(b, hc) { return b.fm ? Math.round(hc * b.fm * 12 * 0.0765) : 0; }
function calcExistingFICA(existingPreTaxMonthly, hc) { return Math.round(hc * existingPreTaxMonthly * 12 * 0.0765); }

function scoreROI(b, hc, mi, industry) {
  if (b.isIncentive) return 50; // Incentives sort below benefits but above low-impact fringe
  const totalCost = calcCost(b, hc, mi, 0.5);
  const totalFICA = calcFICA(b, hc);
  const perEECost = Math.max((totalCost - totalFICA) / Math.max(hc, 1), 0.5);
  const indWeight = (industry && INDUSTRIES[industry]?.benefitWeights?.[b.id]) || 1.0;
  return Math.round((b.ev / perEECost) * b.ai * indWeight);
}

// Mutual exclusivity rules
const CONFLICTS = [
  { ids: [2, 21], msg: "401(k) and SIMPLE IRA cannot cover the same employees. Choose one." },
  { ids: [2, 3], msg: "401(k) and 403(b) serve different employer types. Most employers need only one." },
  { ids: [7, 8], msg: "QSEHRA requires that you do NOT offer group health insurance." },
  { ids: [4, 5], msg: "General-purpose FSA is incompatible with HSA. Use limited-purpose FSA (dental/vision only) alongside HSA." },
];

function getConflicts(selectedIds) {
  const warnings = [];
  CONFLICTS.forEach(c => {
    if (c.ids.every(id => selectedIds.has(id))) warnings.push(c.msg);
  });
  return warnings;
}

function calcCohortValue(selectedIds, cohortId) {
  const cohort = COHORTS.find(c => c.id === cohortId);
  if (!cohort) return 0;
  const relevant = B.filter(b => selectedIds.has(b.id) && cohort.topBids.includes(b.id));
  const base = relevant.reduce((s, b) => s + b.ev, 0);
  const other = B.filter(b => selectedIds.has(b.id) && !cohort.topBids.includes(b.id)).reduce((s, b) => s + b.ev * 0.5, 0);
  return Math.round((base + other) * (cohort.evMult || 1));
}

/* ═══════════════════════════════════════════════════════════════
   STORAGE
   ═══════════════════════════════════════════════════════════════ */
async function saveData(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }
async function loadData(k) { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : null; } catch { return null; } }
async function deleteData(k) { try { localStorage.removeItem(k); return true; } catch { return false; } }
async function listKeys(p) { try { const keys = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(p)) keys.push(k); } return keys; } catch { return []; } }

/* ═══════════════════════════════════════════════════════════════
   UTILITIES
   ═══════════════════════════════════════════════════════════════ */
const cx = (...c) => c.filter(Boolean).join(" ");
const fmt = v => "$" + Math.round(v).toLocaleString();
const T = "#0F2B3C", G = "#1A6B5A", A = "#C6923A";
const CHART_COLORS = ["#1A6B5A","#C6923A","#2563EB","#DC2626","#7C3AED","#059669","#D97706","#4F46E5","#0891B2","#BE185D"];

/* ═══════════════════════════════════════════════════════════════
   SHARED COMPONENTS
   ═══════════════════════════════════════════════════════════════ */
function Row({ label, value, sub, green, bold }) {
  return (<div className="flex items-baseline justify-between"><span className={cx("text-sm", bold ? "font-bold text-gray-900" : "text-gray-600")}>{label}</span><span className={cx("text-sm font-semibold", green ? "text-teal-700" : bold ? "text-gray-900" : "text-gray-800")}>{value}{sub && <span className="text-xs text-gray-400 font-normal ml-1">{sub}</span>}</span></div>);
}

function Tip({ children }) {
  return <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-800 flex gap-2"><span className="text-blue-400 flex-shrink-0">i</span><span>{children}</span></div>;
}

/* ═══════════════════════════════════════════════════════════════
   PACKAGE BUILDER
   ═══════════════════════════════════════════════════════════════ */
function BuilderTab({ onNavigate, cohortBuild, clearCohortBuild }) {
  const [step, setStep] = useState(cohortBuild ? 2 : 0);
  const [org, setOrg] = useState({ headcount: "", budget: "", medianIncome: "", sector: "", turnoverRate: "", existingPreTax: "", entityType: "", has125: "", planYearStart: "", county: "", pctHourly: "", avgTenure: "", existingBenefits: [], wageBands: { under30: "", w30to45: "", w45to65: "", over65: "" } });
  const [challenges, setChallenges] = useState([]);
  const [selected, setSelected] = useState(() => {
    if (cohortBuild) {
      const s = new Set(cohortBuild.topBids || []);
      B.filter(b => b.starter).forEach(b => s.add(b.id));
      s.add(22); // Always add EAP
      return s;
    }
    return new Set();
  });
  const [intensity, setIntensity] = useState(1);
  const [showSave, setShowSave] = useState(false);
  const [saveName, setSaveName] = useState("");
  const [saves, setSaves] = useState([]);
  const [msg, setMsg] = useState("");
  const [showExport, setShowExport] = useState(false);
  const [showRoadmap, setShowRoadmap] = useState(false);
  const [showEmpSummary, setShowEmpSummary] = useState(false);
  const [empCohort, setEmpCohort] = useState(null);
  // Auto-select first cohort when opening employee summary
  const openEmpSummary = () => { if (!empCohort && ind?.cohorts?.[0]) setEmpCohort(ind.cohorts[0]); setShowEmpSummary(true); };
  const [showCompare, setShowCompare] = useState(false);
  const [comparePkg, setComparePkg] = useState(null);
  const [showContact, setShowContact] = useState(false);
  const [contactForm, setContactForm] = useState({ name: "", email: "", phone: "", company: "", notes: "" });
  const [contactSent, setContactSent] = useState(false);
  const [benefitFilter, setBenefitFilter] = useState("all");

  // Clear cohort build flag after initialization
  useEffect(() => { if (cohortBuild && clearCohortBuild) clearCohortBuild(); }, []);

  const ind = INDUSTRIES[org.sector];
  const hc = Number(org.headcount) || 50;
  const mi = Number(org.medianIncome) || (ind?.medianWage || 40000);
  const budget = Number(org.budget) || 0;
  const tr = Number(org.turnoverRate) || (ind?.turnover || 20);
  const existPT = Number(org.existingPreTax) || 0;

  const toggleC = id => setChallenges(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);
  const toggleB = id => setSelected(p => { const s = new Set(p); s.has(id) ? s.delete(id) : s.add(id); return s; });

  const autoSelect = () => {
    const s = new Set();
    const eb = org.existingBenefits || [];
    const tenure = Number(org.avgTenure) || 0;
    const hourlyPct = Number(org.pctHourly) || 50;

    // 1. Section 125 (unless they already have it)
    if (!eb.includes("sec125")) s.add(1);

    // 2. Retirement: select the right plan type
    if (!eb.includes("retirement")) {
      if (hc >= 5) s.add(27); // MERIT mandate awareness
      if (org.entityType === "nonprofit" || org.sector === "Nonprofit/Education") { s.add(3); }
      else if (hc <= 25) { s.add(21); } // SIMPLE IRA for small employers
      else { s.add(2); }
    }

    // 3. Starters
    if (!eb.includes("life")) s.add(9); // Group life
    s.add(11); // PFML is mandatory regardless

    // 4. Challenge-driven additions
    CHALLENGES.filter(c => challenges.includes(c.id)).forEach(c => c.bids.forEach(id => s.add(id)));

    // 4b. ALICE-level driven additions
    const aliceLvl = org.county && {"Androscoggin":43,"Aroostook":44,"Cumberland":33,"Franklin":47,"Hancock":42,"Kennebec":38,"Knox":40,"Lincoln":37,"Oxford":48,"Penobscot":43,"Piscataquis":45,"Sagadahoc":34,"Somerset":47,"Waldo":44,"Washington":50,"York":39}[org.county]
      ? ({"Androscoggin":43,"Aroostook":44,"Cumberland":33,"Franklin":47,"Hancock":42,"Kennebec":38,"Knox":40,"Lincoln":37,"Oxford":48,"Penobscot":43,"Piscataquis":45,"Sagadahoc":34,"Somerset":47,"Waldo":44,"Washington":50,"York":39}[org.county] >= 45 ? "High" : "Moderate")
      : (mi < 40000 ? "High" : mi < 60000 ? "Moderate" : "Lower");
    if (aliceLvl === "High") {
      s.add(15); // Financial coaching
      s.add(16); // Emergency payroll loans
    }
    if (aliceLvl === "High" || aliceLvl === "Moderate") {
      s.add(15); // Financial coaching for Moderate and High
    }

    // 5. Size-based rules
    if (hc >= 50 && !eb.includes("health")) s.add(7);
    if (hc >= 10) s.add(12);
    if (hc < 50 && !eb.includes("health") && !s.has(7) && org.entityType !== "government") s.add(8);
    if (hc >= 5 && !eb.includes("retirement")) s.add(27);

    // 6. Entity type rules
    if (org.entityType === "government") { s.delete(27); s.delete(8); }

    // 7. Conflict resolution
    if (s.has(7) && s.has(8)) s.delete(8);
    if (eb.includes("health") && s.has(8)) s.delete(8);
    if (s.has(2) && s.has(21)) s.delete(21);
    if (s.has(3) && s.has(2)) s.delete(2);
    // MERIT is satisfied by any qualified plan
    if (s.has(2) || s.has(3) || s.has(21)) s.delete(27);
    // HSA + general FSA conflict: if both are in, remove Healthcare FSA
    if (s.has(4) && s.has(5)) s.delete(5);
    if (eb.includes("hsa") && s.has(5)) s.delete(5);

    // 8. EAP (unless they have it)
    if (!eb.includes("eap")) s.add(22);

    // 9. Tenure-based adjustments
    if (tenure > 0 && tenure < 2) {
      s.add(16); // Emergency fund
      s.add(15); // Financial coaching
    }
    if (tenure >= 5) {
      if (!eb.includes("hsa") && !s.has(5)) s.add(4); // HSA only if no FSA conflict
      if (!eb.includes("std_ltd")) s.add(10); // STD/LTD
    }

    // 10. Hourly workforce adjustments
    if (hourlyPct >= 60) {
      s.add(14); // Commuter benefits
      s.add(15); // Financial coaching
    }

    // 11. Industry-specific additions (only if weight >= 1.3)
    if (ind?.benefitWeights) Object.keys(ind.benefitWeights).forEach(id => {
      const nid = Number(id);
      if (ind.benefitWeights[nid] >= 1.3) s.add(nid);
    });

    // 12. SECURE 2.0 additions (require 401k or 403b)
    if (s.has(2) || s.has(3)) {
      // Emergency savings for High ALICE or financial-stress/turnover challenges
      if (aliceLvl === "High" || challenges.includes("financial-stress") || challenges.includes("turnover")) s.add(28);
      // Student loan matching when student-debt challenge or young professional cohort
      if (challenges.includes("student-debt") || challenges.includes("recruitment") || (ind?.cohorts || []).includes("young-pro")) s.add(29);
    }

    // 13. Auto-add Maine tax credits when prerequisites are met
    if (s.has(10) || eb.includes("std_ltd")) s.add(24);
    if (hc <= 20 && (s.has(15) || s.has(22))) s.add(26);

    // 14. Remove benefits they already have (they can re-add manually)
    if (eb.includes("retirement")) { s.delete(2); s.delete(3); s.delete(21); s.delete(27); }
    if (eb.includes("merit_registered")) s.delete(27);
    if (eb.includes("health")) { s.delete(7); s.delete(8); }
    if (eb.includes("life")) s.delete(9);
    if (eb.includes("std_ltd")) s.delete(10);
    if (eb.includes("eap")) s.delete(22);
    if (eb.includes("fsa")) s.delete(5); // Only suppress Healthcare FSA, not DCFSA
    if (eb.includes("hsa")) { s.delete(4); s.delete(5); } // HSA exists, suppress HSA and general FSA

    setSelected(s);
    setStep(2);
  };

  // Auto-fill from industry when selected
  const selectIndustry = (sector) => {
    const ind = INDUSTRIES[sector];
    setOrg(p => ({
      ...p,
      sector,
      turnoverRate: p.turnoverRate || (ind?.turnover || ""),
      medianIncome: p.medianIncome || (ind?.medianWage || ""),
    }));
  };

  const t = intensity === 0 ? 0 : intensity === 1 ? 0.5 : 1;
  const pkg = B.filter(b => selected.has(b.id));
  const totalCost = pkg.reduce((s, b) => s + calcCost(b, hc, mi, t), 0);
  const totalFICA = pkg.reduce((s, b) => s + calcFICA(b, hc), 0);
  const existFICASavings = org.existingPreTax ? calcExistingFICA(existPT, hc) : 0;
  const netCost = totalCost - totalFICA;
  const totalEV = pkg.reduce((s, b) => s + b.ev, 0);
  const voluntaryEV = pkg.filter(b => b.maine !== "MANDATE").reduce((s, b) => s + b.ev, 0);
  const perEE = hc ? Math.round(netCost / hc / 12) : 0;
  const turnCostPerSep = Math.round(mi * (ind?.physicalRisk ? 0.5 : (mi > 55000 ? 0.75 : 0.33)));
  const turnSave = Math.round(hc * (tr / 100) * 0.1 * turnCostPerSep);
  const budPct = budget ? Math.round(netCost / budget * 100) : 0;
  const sorted = [...B].sort((a, b) => scoreROI(b, hc, mi, org.sector) - scoreROI(a, hc, mi, org.sector));

  // Cohort value breakdown - adapt to workforce composition when no industry selected
  const defaultCohorts = (() => {
    if (ind?.cohorts) return ind.cohorts;
    const hourlyPct = Number(org.pctHourly) || 50;
    const tenure = Number(org.avgTenure) || 3;
    const cohorts = [];
    if (hourlyPct >= 60) cohorts.push("young-hourly");
    else cohorts.push("young-pro");
    if (tenure < 2) cohorts.push("seasonal");
    else cohorts.push("mid-career");
    cohorts.push("parents");
    return cohorts;
  })();
  const cohortValues = defaultCohorts.map(cid => {
    const co = COHORTS.find(c => c.id === cid);
    return co ? { ...co, value: calcCohortValue(selected, cid) } : null;
  }).filter(Boolean);

  // Save/load
  const refreshSaves = useCallback(async () => {
    const keys = await listKeys("pkg:");
    const items = [];
    for (const k of keys) { const d = await loadData(k); if (d) items.push({ key: k, ...d }); }
    items.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
    setSaves(items);
  }, []);

  useEffect(() => { if (showSave || showCompare) refreshSaves(); }, [showSave, showCompare, refreshSaves]);

  const handleSave = async () => {
    if (!saveName.trim()) return;
    const key = "pkg:" + saveName.trim().replace(/[^a-zA-Z0-9_-]/g, "_").substring(0, 60);
    await saveData(key, { name: saveName.trim(), org, challenges, selectedIds: [...selected], intensity, savedAt: Date.now() });
    setMsg("Saved!"); setSaveName(""); refreshSaves();
    setTimeout(() => setMsg(""), 3000);
  };

  const handleLoad = (item) => {
    setOrg(item.org); setChallenges(item.challenges || []); setSelected(new Set(item.selectedIds || [])); setIntensity(item.intensity ?? 1);
    setStep(2); setShowSave(false);
  };

  // ─── STEP 0: ORG PROFILE ───
  if (step === 0) return (
    <div className="max-w-2xl mx-auto py-10 sm:py-16 px-4 sm:px-6">
      {/* Progress bar */}
      <div className="flex gap-1 mb-6">{[0,1,2].map(i => <div key={i} className={cx("h-1 flex-1 rounded-full", i <= step ? "bg-teal-600" : "bg-gray-200")} />)}</div>
      <p className="text-xs font-semibold tracking-widest uppercase mb-3" style={{ color: G }}>Step 1 of 3</p>
      <h1 className="text-3xl font-bold text-gray-900 mb-2" style={{ fontFamily: "Georgia,serif" }}>Tell us about your organization</h1>
      <p className="text-gray-500 mb-4">We'll calculate costs, savings, and recommendations specific to your situation.</p>
      <div className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 mb-6">
        <p className="text-xs text-gray-500">This tool provides illustrative estimates for educational purposes. Cost projections, tax savings, and compliance guidance are approximate and should not be relied upon as tax, legal, or benefits advice. Consult a qualified advisor before making benefits decisions. All IRS limits and Maine statutory references reflect the most recent available guidance as of March 2026.</p>
      </div>

      {/* Collapsible ALICE explainer */}
      <details className="rounded-xl overflow-hidden mb-8 border border-blue-200 group">
        <summary className="p-4 cursor-pointer flex items-center justify-between" style={{background:"#0044AA"}}>
          <div>
            <p className="text-sm font-bold text-white">What is ALICE?</p>
            <p className="text-xs text-blue-200 mt-0.5"><strong className="text-white">40%</strong> of Maine households are below the ALICE threshold of financial survival (245,098 households).</p>
          </div>
          <span className="text-blue-200 text-xs ml-3 flex-shrink-0 group-open:hidden">Learn more +</span>
        </summary>
        <div className="p-4 bg-blue-50 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="text-center"><div className="text-2xl font-bold" style={{color:"#0044AA"}}>40%</div><div className="text-xs text-gray-600">of Maine households below ALICE threshold</div></div>
            <div className="text-center"><div className="text-2xl font-bold" style={{color:"#0044AA"}}>245,098</div><div className="text-xs text-gray-600">households in poverty (11%) or ALICE (29%)</div></div>
            <div className="text-center"><div className="text-2xl font-bold" style={{color:"#0044AA"}}>17%</div><div className="text-xs text-gray-600">growth in ALICE population since 2010</div></div>
          </div>
          <div className="bg-white rounded-lg p-3 border border-blue-100">
            <p className="text-xs text-gray-700"><strong>The Survival Budget gap:</strong> A Maine family of four needs $91,104/year to cover basic expenses. Two full-time workers earning typical ALICE wages bring in ~$72,000, leaving a $19,000+ annual shortfall. A single parent with one child in childcare needs $26.99/hour but the median wage for personal care aides, janitors, and retail workers is $18-$20/hour.</p>
          </div>
          <div className="bg-white rounded-lg p-3 border border-blue-100">
            <p className="text-xs text-gray-700"><strong>Hardest-hit populations:</strong> 74% of single female-headed households are ALICE (vs 14% of married households with kids). The oldest (53%) and youngest (56%) household segments face the highest rates. 58% of Black, 50% of AI/AN, and 44% of Asian households in Maine are ALICE vs 40% of white households.</p>
          </div>
          <p className="text-xs text-gray-500">Tax-advantaged benefits close this gap by stretching take-home pay, reducing out-of-pocket costs, and building long-term financial security.</p>
          <p className="text-xs text-gray-400">Source: United Way of Southern Maine, United For ALICE, ALICE Employer Summit 2025-2026.</p>
        </div>
      </details>

      {/* Industry first */}
      <div className="mb-6">
        <label className="block text-sm font-semibold text-gray-800 mb-1">Industry</label>
        <select value={org.sector} onChange={e => selectIndustry(e.target.value)} className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-900 outline-none focus:ring-2 focus:ring-teal-600">
          <option value="">Select your industry...</option>
          {Object.entries(INDUSTRIES).map(([s, d]) => <option key={s} value={s}>{s} ({d.turnover}% turnover, {fmt(d.medianWage)} median, {d.alicePercent}% ALICE)</option>)}
        </select>
        {ind && <p className="text-xs text-teal-700 mt-1">Auto-filled typical values for {org.sector}. Adjust below if yours differ.</p>}
      </div>

      {/* Entity type */}
      <div className="mb-6">
        <label className="block text-sm font-semibold text-gray-800 mb-1">Organization Type</label>
        <div className="flex flex-wrap gap-2">
          {[{k:"for-profit",l:"For-Profit"},{k:"nonprofit",l:"Nonprofit"},{k:"government",l:"Government"}].map(et => (
            <button key={et.k} onClick={() => setOrg(p => ({...p, entityType: p.entityType === et.k ? "" : et.k}))} className={cx("px-4 py-2 rounded-lg text-sm font-medium border transition", org.entityType === et.k ? "border-teal-600 bg-teal-50 text-teal-800" : "border-gray-200 text-gray-600 hover:border-gray-300")}>{et.l}</button>
          ))}
        </div>
        {org.entityType === "government" && <p className="text-xs text-amber-600 mt-2">Government entities are exempt from MERIT but may have their own retirement systems.</p>}
      </div>

      {/* Core numeric inputs */}
      <div className="space-y-5">
        {[
          { k: "headcount", l: "Total Employees (all W-2: full-time, part-time, seasonal)", p: "e.g. 75", n: "Used for ACA (50+ FTE), PFML (all), MERIT (5+), per-employee costs" },
          { k: "medianIncome", l: "Median Employee Income ($)", p: ind ? `e.g. ${ind.medianWage}` : "e.g. 42000", n: "Used for PFML premiums, ALICE likelihood, benefit value" },
        ].map(f => (
          <div key={f.k}>
            <label className="block text-sm font-semibold text-gray-800 mb-1">{f.l}</label>
            <input type="number" value={org[f.k] || ""} onChange={e => setOrg(p => ({ ...p, [f.k]: e.target.value ? Number(e.target.value) : "" }))} placeholder={f.p} className="w-full border border-gray-300 rounded-lg px-4 py-3 text-lg text-gray-900 focus:ring-2 focus:ring-teal-600 outline-none" />
            <p className="text-xs text-gray-400 mt-1">{f.n}</p>
          </div>
        ))}
      </div>

      {/* County */}
      <div className="mt-6">
        <label className="block text-sm font-semibold text-gray-800 mb-1">Maine County</label>
        <select value={org.county || ""} onChange={e => setOrg(p => ({...p, county: e.target.value}))} className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-900 outline-none focus:ring-2 focus:ring-teal-600">
          <option value="">Select your county...</option>
          {[["Androscoggin",43],["Aroostook",44],["Cumberland",33],["Franklin",47],["Hancock",42],["Kennebec",38],["Knox",40],["Lincoln",37],["Oxford",48],["Penobscot",43],["Piscataquis",45],["Sagadahoc",34],["Somerset",47],["Waldo",44],["Washington",50],["York",39]].map(([c,pct]) => <option key={c} value={c}>{c} County ({pct}% below ALICE threshold)</option>)}
        </select>
        <p className="text-xs text-gray-400 mt-1">Gives you county-specific ALICE data and local context</p>
      </div>

      {/* Workforce ALICE Estimator */}
      {org.headcount && (
        <details className="mt-6 rounded-xl overflow-hidden border border-blue-200 group">
          <summary className="p-4 cursor-pointer flex items-center justify-between" style={{background:"#0044AA"}}>
            <div>
              <p className="text-sm font-bold text-white">Estimate your ALICE workforce</p>
              <p className="text-xs text-blue-200 mt-0.5">Optional. Helps us prioritize the right benefits for your employees.</p>
            </div>
            <span className="text-blue-200 text-xs ml-3 flex-shrink-0 group-open:hidden">Open +</span>
          </summary>
          <div className="p-4 bg-blue-50 space-y-4">
            <p className="text-xs text-gray-600">How many of your {org.headcount || "___"} employees fall into each wage range? (Rough estimates are fine.)</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { k: "under30", l: "Under $30K", color: "#C53030", tip: "Deep ALICE / Poverty" },
                { k: "w30to45", l: "$30K - $45K", color: "#C6923A", tip: "Core ALICE" },
                { k: "w45to65", l: "$45K - $65K", color: "#2563EB", tip: "Approaching stability" },
                { k: "over65", l: "Over $65K", color: "#276749", tip: "Above ALICE threshold" },
              ].map(wb => (
                <div key={wb.k}>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">{wb.l}</label>
                  <input type="number" value={org.wageBands?.[wb.k] || ""} onChange={e => setOrg(p => ({...p, wageBands: {...(p.wageBands||{}), [wb.k]: e.target.value ? Number(e.target.value) : ""}}))} placeholder="0" min={0} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:ring-2 focus:ring-teal-600 outline-none" />
                  <p className="text-xs mt-0.5" style={{color: wb.color}}>{wb.tip}</p>
                </div>
              ))}
            </div>
            {(() => {
              const wb = org.wageBands || {};
              const u30 = Number(wb.under30) || 0;
              const w3045 = Number(wb.w30to45) || 0;
              const w4565 = Number(wb.w45to65) || 0;
              const o65 = Number(wb.over65) || 0;
              const total = u30 + w3045 + w4565 + o65;
              if (total === 0) return null;
              const aliceCount = u30 + w3045;
              const nearAlice = w4565;
              const alicePct = Math.round(aliceCount / total * 100);
              const survivalGap = u30 * 19000 + w3045 * 8000;
              return (
                <div className="bg-white rounded-xl p-4 border border-blue-200 space-y-3">
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div><div className="text-2xl font-bold" style={{color:"#C53030"}}>{aliceCount}</div><div className="text-xs text-gray-500">employees below ALICE threshold</div></div>
                    <div><div className="text-2xl font-bold" style={{color:"#C6923A"}}>{alicePct}%</div><div className="text-xs text-gray-500">of your workforce is ALICE</div></div>
                    <div><div className="text-2xl font-bold" style={{color:"#2563EB"}}>{nearAlice}</div><div className="text-xs text-gray-500">approaching stability (one crisis away)</div></div>
                  </div>
                  <div className="flex rounded-full overflow-hidden h-4">
                    {u30 > 0 && <div style={{width: `${u30/total*100}%`, background:"#C53030"}} title={`${u30} under $30K`} />}
                    {w3045 > 0 && <div style={{width: `${w3045/total*100}%`, background:"#C6923A"}} title={`${w3045} $30-45K`} />}
                    {w4565 > 0 && <div style={{width: `${w4565/total*100}%`, background:"#2563EB"}} title={`${w4565} $45-65K`} />}
                    {o65 > 0 && <div style={{width: `${o65/total*100}%`, background:"#276749"}} title={`${o65} over $65K`} />}
                  </div>
                  <div className="flex justify-between text-xs text-gray-400">
                    <span>Deep ALICE</span><span>Core ALICE</span><span>Near-stable</span><span>Above threshold</span>
                  </div>
                  <div className="bg-red-50 rounded-lg p-3">
                    <p className="text-xs text-red-800">Your {aliceCount} ALICE employees face a combined estimated survival budget gap of <strong>{fmt(survivalGap)}/year</strong>. Tax-advantaged benefits don't close this gap entirely, but pre-tax deductions, employer seeds, and emergency savings programs can recover 20-40% of it.</p>
                  </div>
                  {total !== Number(org.headcount) && <p className="text-xs text-amber-600">Note: Your wage bands total {total} employees but you entered {org.headcount} above. Adjust if needed.</p>}
                </div>
              );
            })()}
          </div>
        </details>
      )}

      {/* What do you already offer? */}
      <div className="mt-8">
        <label className="block text-sm font-semibold text-gray-800 mb-2">Benefits you currently offer <span className="font-normal text-gray-400">(select all that apply)</span></label>
        <p className="text-xs text-gray-400 mb-2">Not sure? Just check the ones you know about. We'll recommend what's missing.</p>
        <div className="flex flex-wrap gap-2">
          {[
            {k:"sec125",l:"Pre-Tax Deductions (Section 125)", tip:"If employee health premiums come out of paychecks before taxes, you probably have one"},
            {k:"retirement",l:"Retirement Plan", tip:null},
            {k:"health",l:"Health Insurance", tip:null},
            {k:"dental_vision",l:"Dental / Vision", tip:null},
            {k:"life",l:"Life Insurance", tip:null},
            {k:"std_ltd",l:"Disability Insurance", tip:null},
            {k:"fsa",l:"Flexible Spending Account", tip:null},
            {k:"hsa",l:"Health Savings Account", tip:null},
            {k:"eap",l:"Employee Assistance Program", tip:"Confidential counseling benefit, often through a carrier like KGA or ComPsych"},
          ].map(b => {
            const on = (org.existingBenefits || []).includes(b.k);
            return <button key={b.k} title={b.tip || ""} onClick={() => setOrg(p => ({...p, existingBenefits: on ? (p.existingBenefits||[]).filter(x=>x!==b.k) : [...(p.existingBenefits||[]), b.k]}))} className={cx("px-3 py-1.5 rounded-lg text-xs font-medium border transition", on ? "border-teal-600 bg-teal-50 text-teal-800" : "border-gray-200 text-gray-500 hover:border-gray-300")}>{on ? "\u2713 " : ""}{b.l}</button>;
          })}
        </div>
        <p className="text-xs text-gray-400 mt-2">We'll focus recommendations on what you're missing, not what you already have.</p>
      </div>

      {/* Compliance status */}
      <div className="mt-5">
        <label className="block text-sm font-semibold text-gray-800 mb-1">Maine compliance registrations</label>
        <p className="text-xs text-gray-400 mb-2">Two new Maine laws require employer action. Check if you've already completed these.</p>
        <div className="flex flex-wrap gap-2">
          {[
            {k:"pfml_registered",l:"Paid Family Leave (PFML) Registered"},
            {k:"merit_registered",l:"Retirement Mandate (MERIT) Registered or Exempt"},
          ].map(b => {
            const on = (org.existingBenefits || []).includes(b.k);
            return <button key={b.k} onClick={() => setOrg(p => ({...p, existingBenefits: on ? (p.existingBenefits||[]).filter(x=>x!==b.k) : [...(p.existingBenefits||[]), b.k]}))} className={cx("px-3 py-1.5 rounded-lg text-xs font-medium border transition", on ? "border-green-600 bg-green-50 text-green-800" : "border-gray-200 text-gray-500 hover:border-gray-300")}>{on ? "\u2713 " : ""}{b.l}</button>;
          })}
        </div>
        <p className="text-xs text-gray-400 mt-2">PFML (Paid Family & Medical Leave): all employers must register at pfml.maine.gov. MERIT: employers with 5+ employees must register at meritsaves.org or certify they offer a retirement plan. Not sure? Leave unchecked and we'll flag it.</p>
      </div>

      {/* Refine your analysis - collapsible */}
      <details className="mt-8 border border-gray-200 rounded-xl">
        <summary className="p-4 cursor-pointer flex items-center justify-between">
          <span className="text-sm font-semibold text-gray-700">Refine your analysis <span className="font-normal text-gray-400">(optional)</span></span>
          <span className="text-xs text-gray-400">More inputs = better recommendations</span>
        </summary>
        <div className="p-4 pt-0 space-y-5">
          {/* Budget and turnover */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-800 mb-1">Annual Benefits Budget ($)</label>
              <input type="number" value={org.budget || ""} onChange={e => setOrg(p => ({ ...p, budget: e.target.value ? Number(e.target.value) : "" }))} placeholder="e.g. 150000" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-gray-900 focus:ring-2 focus:ring-teal-600 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-800 mb-1">Annual Turnover Rate (%)</label>
              <input type="number" value={org.turnoverRate || ""} onChange={e => setOrg(p => ({ ...p, turnoverRate: e.target.value ? Number(e.target.value) : "" }))} placeholder={ind ? `e.g. ${ind.turnover}` : "e.g. 25"} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-gray-900 focus:ring-2 focus:ring-teal-600 outline-none" />
            </div>
          </div>

          {/* Plan year */}
          <div>
            <label className="block text-sm font-semibold text-gray-800 mb-1">Benefits Plan Year Start</label>
            <select value={org.planYearStart || ""} onChange={e => setOrg(p => ({...p, planYearStart: e.target.value}))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-gray-900 outline-none focus:ring-2 focus:ring-teal-600">
              <option value="">January 1 (default)</option>
              {["February","March","April","May","June","July","August","September","October","November","December"].map((m,i) => <option key={m} value={String(i+2)}>{m} 1</option>)}
            </select>
          </div>

          {/* Workforce composition */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-800 mb-1">Approximate % Hourly Workers</label>
              <input type="number" value={org.pctHourly || ""} onChange={e => setOrg(p => ({ ...p, pctHourly: e.target.value ? Number(e.target.value) : "" }))} placeholder="e.g. 70" min={0} max={100} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-gray-900 focus:ring-2 focus:ring-teal-600 outline-none" />
              <p className="text-xs text-gray-400 mt-1">Affects enrollment strategy and benefit communication approach</p>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-800 mb-1">Average Employee Tenure (years)</label>
              <input type="number" value={org.avgTenure || ""} onChange={e => setOrg(p => ({ ...p, avgTenure: e.target.value ? Number(e.target.value) : "" }))} placeholder="e.g. 3" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-gray-900 focus:ring-2 focus:ring-teal-600 outline-none" />
              <p className="text-xs text-gray-400 mt-1">Short tenure = focus on immediate-impact benefits. Long tenure = retirement and long-term plans</p>
            </div>
          </div>
        </div>
      </details>

      <div className="flex gap-3 mt-8">
        <button onClick={() => setShowSave(true)} className="px-5 py-3 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 font-medium">Load Saved</button>
        <button onClick={() => setStep(1)} disabled={!org.headcount} className="flex-1 py-4 rounded-lg font-semibold text-white transition disabled:opacity-30" style={{ background: T }}>Continue</button>
      </div>

      {/* Save/Load Modal */}
      {showSave && (
        <div className="fixed inset-0 bg-black bg-opacity-40 z-50 flex items-center justify-center p-4" onClick={() => setShowSave(false)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[80vh] overflow-auto" onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b"><div className="flex justify-between"><h3 className="text-lg font-bold" style={{ fontFamily: "Georgia,serif" }}>Saved Packages</h3><button onClick={() => setShowSave(false)} className="text-gray-400 text-xl">&times;</button></div></div>
            <div className="p-5">
              {saves.length === 0 ? <p className="text-sm text-gray-400">No saved packages yet.</p> :
                <div className="space-y-2">{saves.map(s => (
                  <div key={s.key} className="flex items-center justify-between p-3 rounded-lg border hover:bg-gray-50">
                    <div><div className="text-sm font-semibold">{s.name}</div><div className="text-xs text-gray-500">{s.org?.headcount} EE | {s.selectedIds?.length} benefits | {new Date(s.savedAt).toLocaleDateString()}</div></div>
                    <div className="flex gap-2"><button onClick={() => handleLoad(s)} className="px-3 py-1.5 text-xs rounded-lg text-white" style={{ background: T }}>Load</button><button onClick={async () => { await deleteData(s.key); refreshSaves(); }} className="px-3 py-1.5 text-xs rounded-lg text-red-600 border border-red-200 hover:bg-red-50">Del</button></div>
                  </div>
                ))}</div>}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // ─── STEP 1: CHALLENGES ───
  if (step === 1) {
    // Pre-check industry-suggested challenges
    const suggestedChallenges = ind?.topChallenges || [];
    return (
      <div className="max-w-3xl mx-auto py-8 sm:py-12 px-4 sm:px-6">
        <div className="flex gap-1 mb-6">{[0,1,2].map(i => <div key={i} className={cx("h-1 flex-1 rounded-full", i <= step ? "bg-teal-600" : "bg-gray-200")} />)}</div>
        <p className="text-xs font-semibold tracking-widest uppercase mb-3" style={{ color: G }}>Step 2 of 3</p>
        <h1 className="text-3xl font-bold text-gray-900 mb-2" style={{ fontFamily: "Georgia,serif" }}>What challenges are you facing?</h1>
        <p className="text-gray-500 mb-4">Select challenges to get targeted recommendations, or skip to see all benefits.</p>
        {suggestedChallenges.length > 0 && (
          <Tip>Common challenges for {org.sector} employers: {suggestedChallenges.map(id => CHALLENGES.find(c => c.id === id)?.label).filter(Boolean).join(", ")}. Tap to select, or use "Use Industry Defaults" below.</Tip>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-6">{CHALLENGES.map(c => {
          const on = challenges.includes(c.id);
          const suggested = suggestedChallenges.includes(c.id);
          return (
            <button key={c.id} onClick={() => toggleC(c.id)} className={cx("p-4 rounded-xl border-2 text-left transition-all", on ? "border-teal-700 bg-teal-50" : suggested ? "border-teal-200 bg-white hover:border-teal-400" : "border-gray-200 bg-white hover:border-gray-300")}>
              <div className="text-xl mb-1">{c.icon}</div>
              <div className={cx("text-sm font-semibold", on ? "text-teal-900" : "text-gray-700")}>{c.label}</div>
              <div className="text-xs text-gray-400 mt-0.5">{c.bids.length} benefits</div>
              {suggested && !on && <div className="text-xs text-teal-600 mt-1">Common in {org.sector}</div>}
            </button>
          );
        })}</div>
        <div className="flex gap-3 mt-10">
          <button onClick={() => setStep(0)} className="px-6 py-3 border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50 font-medium">Back</button>
          {suggestedChallenges.length > 0 && challenges.length === 0 && (
            <button onClick={() => setChallenges(suggestedChallenges)} className="px-6 py-3 rounded-lg font-medium text-white" style={{ background: G }}>Use Industry Defaults</button>
          )}
          <button onClick={autoSelect} className="flex-1 py-3 rounded-lg font-semibold text-white" style={{ background: T }}>{challenges.length > 0 ? "Build My Package" : "Build Package (All Categories)"}</button>
        </div>
      </div>
    );
  }

  // ─── STEP 2: PACKAGE BUILDER ───
  const size = hc <= 50 ? "Small" : hc <= 250 ? "Mid-Size" : "Large";
  const countyALICE = {"Androscoggin":43,"Aroostook":44,"Cumberland":33,"Franklin":47,"Hancock":42,"Kennebec":38,"Knox":40,"Lincoln":37,"Oxford":48,"Penobscot":43,"Piscataquis":45,"Sagadahoc":34,"Somerset":47,"Waldo":44,"Washington":50,"York":39};
  const aliceLevel = org.county && countyALICE[org.county]
    ? (countyALICE[org.county] >= 45 ? "High" : countyALICE[org.county] >= 38 ? "Moderate" : "Lower")
    : (mi < 45000 ? "High" : mi < 65000 ? "Moderate" : "Lower");
  const aliceSource = org.county ? `${org.county} County (${countyALICE[org.county]}% below threshold)` : "based on median income";

  // PFML decision prompt
  const pfmlSelected = selected.has(11);

  // Personalized compliance calendar
  const personalCal = [];
  if (selected.has(11) || selected.has(12)) personalCal.push({ d: "Jan 1", r: "PFML: New benefit year. Q4 wage report due Jan 31.", l: "med" });
  personalCal.push({ d: "Jan 31", r: "W-2 deadline." + (selected.has(9) ? " Include imputed life in Boxes 1,3,5." : "") + (selected.has(11) ? " PFML in Box 14." : ""), l: "med" });
  if (selected.has(20)) personalCal.push({ d: "Mar 15", r: "ETIF annual report to DECD.", l: "med" });
  if (selected.has(11)) personalCal.push({ d: "Quarterly", r: "PFML wage reporting + premium payment.", l: "med" });
  if (selected.has(11)) personalCal.push({ d: "May 1, 2026", r: "PFML benefits go live.", l: "high" });
  if (selected.has(2) || selected.has(3)) personalCal.push({ d: "Jul 31", r: "Form 5500 filing deadline (extension Oct 15).", l: "med" });
  personalCal.push({ d: "Oct-Nov", r: "Open enrollment." + (selected.has(13) ? " Distribute SLRTC info." : ""), l: "med" });
  if (selected.has(5) || selected.has(6)) personalCal.push({ d: "Dec 31", r: "FSA plan year ends. Run-out period begins.", l: "low" });
  if (selected.has(21)) personalCal.push({ d: "Nov 1 - Dec 31", r: "SIMPLE IRA: 60-day employee notification period for next plan year.", l: "med" });
  if (selected.has(27) && !selected.has(2) && !selected.has(3) && !selected.has(21)) personalCal.push({ d: "Immediate", r: "MERIT: Register at meritsaves.org or certify exemption. Penalties active ($20-$100/EE).", l: "high" });
  if (selected.has(12)) personalCal.push({ d: "Ongoing", r: "Earned Paid Leave accrual tracking. PFML poster.", l: "low" });
  if (selected.has(29)) personalCal.push({ d: "Annually", r: "SECURE 2.0 Student Loan Matching: collect employee loan payment certifications.", l: "med" });
  if (selected.has(28)) personalCal.push({ d: "Ongoing", r: "PLESA: monitor $2,500 cap. Excess auto-rolls to Roth retirement account.", l: "low" });

  // Alert count for collapsing
  const alerts = [];
  if (pfmlSelected) alerts.push({ type: "pfml", color: "amber" });
  if (selected.has(27)) alerts.push({ type: "merit", color: "blue" });
  if (existPT > 0 && selected.has(1)) alerts.push({ type: "fica", color: "teal" });
  getConflicts(selected).forEach(w => alerts.push({ type: "conflict", msg: w, color: "red" }));
  if (selected.has(10) && !selected.has(24)) alerts.push({ type: "mecredit1", color: "green" });
  if (hc <= 20 && (selected.has(15) || selected.has(22)) && !selected.has(26)) alerts.push({ type: "mecredit2", color: "green" });

  // Benefit filter
  const categories = [...new Set(B.map(b => b.cat))];
  const filteredSorted = sorted.filter(b => {
    if (benefitFilter === "selected") return selected.has(b.id);
    if (benefitFilter === "available") return !selected.has(b.id);
    if (benefitFilter !== "all") return b.cat === benefitFilter;
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto py-6 sm:py-8 px-4 sm:px-6">
      <div className="flex gap-1 mb-4">{[0,1,2].map(i => <div key={i} className={cx("h-1 flex-1 rounded-full", i <= step ? "bg-teal-600" : "bg-gray-200")} />)}</div>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-4">
        <div>
          <p className="text-xs font-semibold tracking-widest uppercase mb-1" style={{ color: G }}>Step 3 of 3</p>
          <h1 className="text-2xl font-bold text-gray-900" style={{ fontFamily: "Georgia,serif" }}>Your Benefits Package</h1>
          <p className="text-sm text-gray-500">{size} {org.entityType ? org.entityType.charAt(0).toUpperCase() + org.entityType.slice(1) + " " : ""}{org.sector || "Maine"} Employer | {hc} EEs | {fmt(mi)} median | Turnover: {tr}%{(org.existingBenefits||[]).length > 0 ? ` | ${(org.existingBenefits||[]).length} existing benefits` : ""}</p>
          <p className="text-xs mt-1" style={{color: aliceLevel === "High" ? "#C53030" : aliceLevel === "Moderate" ? "#C6923A" : "#276749"}}><strong>ALICE Likelihood: {aliceLevel}</strong> ({aliceSource}) {aliceLevel === "High" ? "- Focus on employer-funded, auto-enrolled benefits. Every pre-tax dollar matters." : aliceLevel === "Moderate" ? "- Accessibility and plain-language enrollment matter." : "- Focus on tax optimization and competitive positioning."}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex gap-2">
            <button onClick={() => setStep(1)} className="px-3 py-2 text-xs border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50">Edit Challenges</button>
            <button onClick={() => { setStep(0); setSelected(new Set()); setChallenges([]); }} className="px-3 py-2 text-xs border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50">Restart</button>
            <button onClick={() => setShowSave(true)} className="px-3 py-2 text-xs rounded-lg text-white" style={{ background: G }}>Save/Load</button>
          </div>
          {msg && <span className="text-xs text-teal-700 font-medium">{msg}</span>}
        </div>
      </div>

      {/* Collapsible alerts */}
      {alerts.length > 0 && (
        <details className="mb-4 rounded-xl border border-amber-200 bg-amber-50" open={alerts.some(a => a.color === "red")}>
          <summary className="p-3 cursor-pointer flex items-center justify-between">
            <span className="text-sm font-semibold text-amber-900">{alerts.length} alert{alerts.length > 1 ? "s" : ""} and recommendation{alerts.length > 1 ? "s" : ""}</span>
            <span className="text-xs text-amber-600">Click to expand</span>
          </summary>
          <div className="px-3 pb-3 space-y-2">
            {pfmlSelected && (
              <div className="bg-white border border-amber-200 rounded-lg p-3"><p className="text-xs"><strong className="text-amber-900">PFML:</strong> <span className="text-amber-800">Benefits live May 1, 2026. {hc < 15 ? "Your employees pay 0.5% of wages. Employers with fewer than 15 employees are exempt from the employer share, so your cost is $0. You must still register and collect/remit employee premiums." : "Premium is 1% of wages split 50/50 (0.5% employer, 0.5% employee)."} State plan (Aflac administers) vs Private plan ($500 fee, integrates with STD/LTD).</span></p></div>
            )}
            {selected.has(27) && (
              <div className="bg-white border border-blue-200 rounded-lg p-3"><p className="text-xs"><strong className="text-blue-900">Retirement Mandate:</strong> <span className="text-blue-800">5+ EEs must offer retirement plan or enroll in MERIT. {(selected.has(2) || selected.has(3) || selected.has(21)) ? "Your selected plan satisfies this." : "Add a 401(k), SIMPLE IRA, or 403(b)."} Penalties: $20-$100/EE.</span></p></div>
            )}
            {existPT > 0 && selected.has(1) && (
              <div className="bg-white border border-teal-200 rounded-lg p-3"><p className="text-xs"><strong className="text-teal-900">FICA Unlock:</strong> <span className="text-teal-800">Section 125 saves {fmt(existFICASavings)}/yr on your existing {fmt(existPT)}/EE/mo spend.</span></p></div>
            )}
            {getConflicts(selected).map((w, i) => (
              <div key={i} className="bg-white border border-red-200 rounded-lg p-3"><p className="text-xs"><strong className="text-red-700">Conflict:</strong> <span className="text-red-600">{w}</span></p></div>
            ))}
            {selected.has(10) && !selected.has(24) && (
              <div className="bg-white border border-green-200 rounded-lg p-3"><p className="text-xs text-green-800">STD/LTD selected. Maine offers a <strong>Disability Protection Credit</strong>. <button onClick={() => toggleB(24)} className="underline font-bold">Add it</button></p></div>
            )}
            {hc <= 20 && (selected.has(15) || selected.has(22)) && !selected.has(26) && (
              <div className="bg-white border border-green-200 rounded-lg p-3"><p className="text-xs text-green-800">20 or fewer EEs: Maine offers a <strong>Wellness Programs Credit</strong>. <button onClick={() => toggleB(26)} className="underline font-bold">Add it</button></p></div>
            )}
          </div>
        </details>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Benefit picker */}
        <div className="lg:col-span-7">
          <div className="bg-white border border-gray-200 rounded-xl p-4 mb-4">
            <div className="flex items-center justify-between"><label className="text-sm font-semibold text-gray-700">Investment Level</label><span className="text-sm font-bold" style={{ color: G }}>{["Conservative", "Moderate", "Aggressive"][intensity]}</span></div>
            <input type="range" min={0} max={2} step={1} value={intensity} onChange={e => setIntensity(+e.target.value)} className="w-full mt-2 accent-teal-700" />
            <div className="flex justify-between text-xs text-gray-400 mt-1"><span>Lower cost</span><span>Higher impact</span></div>
            <p className="text-xs text-gray-400 mt-1">Adjusts cost estimates from minimum to maximum within each benefit's typical range.</p>
          </div>
          {/* Filter tabs */}
          <div className="flex gap-1.5 flex-wrap mb-3">
            {[{k:"all",l:"All"},{k:"selected",l:`Selected (${selected.size})`},{k:"available",l:"Available"}].map(f => (
              <button key={f.k} onClick={() => setBenefitFilter(f.k)} className={cx("px-2.5 py-1 rounded-full text-xs font-medium transition", benefitFilter === f.k ? "text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200")} style={benefitFilter === f.k ? { background: T } : {}}>{f.l}</button>
            ))}
            <span className="text-gray-300 mx-1">|</span>
            {categories.map(cat => (
              <button key={cat} onClick={() => setBenefitFilter(benefitFilter === cat ? "all" : cat)} className={cx("px-2.5 py-1 rounded-full text-xs font-medium transition", benefitFilter === cat ? "text-white" : "bg-gray-100 text-gray-500 hover:bg-gray-200")} style={benefitFilter === cat ? { background: G } : {}}>{cat}</button>
            ))}
          </div>
          <div className="space-y-1.5">{(() => {
            const CAT_ORDER = ["Health & Wellness","Retirement","Income Protection","Family & Caregiving","Education & Financial Wellness","Maine Programs"];
            // When filtering by a specific category, don't show headers
            const showHeaders = benefitFilter === "all" || benefitFilter === "selected" || benefitFilter === "available";
            if (!showHeaders) return filteredSorted.map(b => {
              const on = selected.has(b.id);
              const cost = calcCost(b, hc, mi, t);
              const fica = calcFICA(b, hc);
              const net = cost - fica;
              const indBoost = ind?.benefitWeights?.[b.id];
              return (
                <div key={b.id} onClick={() => toggleB(b.id)} className={cx("flex items-center gap-3 p-3 rounded-xl cursor-pointer border-2 transition-all", on ? "border-teal-700 bg-teal-50" : "border-transparent bg-white hover:border-gray-200")}>
                  <div className={cx("w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 text-xs font-bold", on ? "border-teal-700 bg-teal-700 text-white" : "border-gray-300")}>{on && "\u2713"}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-gray-900">{b.n}</span>
                      {b.maine && <span className="text-xs px-1.5 py-0.5 rounded font-bold" style={{ background: "#276749", color: "white" }}>{typeof b.maine === "string" ? b.maine : "ME"}</span>}
                      {b.starter && <span className="text-xs px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">Starter</span>}
                      {indBoost && indBoost >= 1.3 && <span className="text-xs px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 font-semibold">Rec'd</span>}
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5" style={{display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical",overflow:"hidden"}}>{b.desc}</p>
                  </div>
                  <div className="text-right flex-shrink-0 w-20 sm:w-28">
                    <div className="text-sm font-bold text-gray-900">{b.isIncentive ? "Tax Credit" : b.maine === "MANDATE" ? "Mandatory" : net > 0 ? fmt(net) : fmt(0)}</div>
                    {fica > 0 && <div className="text-xs" style={{ color: G }}>-{fmt(fica)} FICA</div>}
                    <div className="text-xs text-gray-400">{b.cx}</div>
                  </div>
                </div>
              );
            });
            // Grouped view
            const grouped = {};
            filteredSorted.forEach(b => { if (!grouped[b.cat]) grouped[b.cat] = []; grouped[b.cat].push(b); });
            const orderedCats = CAT_ORDER.filter(c => grouped[c]);
            return orderedCats.map(cat => (
              <div key={cat}>
                <div className="flex items-center gap-2 mb-1.5 mt-3 first:mt-0"><div className="h-px flex-1 bg-gray-200" /><span className="text-xs font-bold uppercase tracking-wider text-gray-400 px-2 whitespace-nowrap">{cat}</span><div className="h-px flex-1 bg-gray-200" /></div>
                {grouped[cat].map(b => {
            const on = selected.has(b.id);
            const cost = calcCost(b, hc, mi, t);
            const fica = calcFICA(b, hc);
            const net = cost - fica;
            const indBoost = ind?.benefitWeights?.[b.id];
            return (
              <div key={b.id} onClick={() => toggleB(b.id)} className={cx("flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all", on ? "border-teal-700 bg-teal-50" : "border-gray-100 bg-white hover:border-gray-200")}>
                <div className={cx("w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 text-xs font-bold", on ? "border-teal-700 bg-teal-700 text-white" : "border-gray-300")}>{on && "\u2713"}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1 sm:gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-gray-900">{b.n}</span>
                    {b.maine && <span className="text-xs px-1.5 py-0.5 rounded font-bold" style={{ background: "#276749", color: "white" }}>{typeof b.maine === "string" ? b.maine : "ME"}</span>}
                    {b.starter && <span className="text-xs px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">Starter</span>}
                    {indBoost && indBoost >= 1.3 && <span className="text-xs px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 font-semibold">Rec'd</span>}
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5" style={{display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical",overflow:"hidden"}}>{b.desc}</p>
                </div>
                <div className="text-right flex-shrink-0 w-20 sm:w-28">
                  <div className="text-sm font-bold text-gray-900">{b.isIncentive ? "Tax Credit" : b.maine === "MANDATE" ? "Mandatory" : net > 0 ? fmt(net) : fmt(0)}</div>
                  {fica > 0 && <div className="text-xs" style={{ color: G }}>-{fmt(fica)} FICA</div>}
                  <div className="text-xs text-gray-400">{b.cx}</div>
                </div>
              </div>
            );
          })}
              </div>
            ));
          })()}</div>
          {filteredSorted.length === 0 && <p className="text-center text-sm text-gray-400 py-8">No benefits match this filter.</p>}
        </div>

        {/* Right: Summary */}
        <div className="lg:col-span-5"><div className="lg:sticky lg:top-20 space-y-4">
          {/* Package summary */}
          <div className="bg-white border border-gray-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3"><span className="text-sm font-semibold text-gray-700">Package Summary</span><span className="text-xs text-gray-400">{selected.size} benefits</span></div>
            {budget > 0 && <div className="mb-4"><div className="flex justify-between text-xs mb-1"><span className="text-gray-500">Budget</span><span className={cx("font-bold", budPct > 100 ? "text-red-600" : "text-teal-700")}>{budPct}%</span></div><div className="h-2 bg-gray-100 rounded-full overflow-hidden"><div className={cx("h-full rounded-full transition-all", budPct > 100 ? "bg-red-500" : "bg-teal-600")} style={{ width: `${Math.min(budPct, 100)}%` }} /></div></div>}
            <div className="space-y-2">
              <Row label="Gross cost" value={fmt(totalCost)} sub="/yr" />
              <Row label="Package FICA savings" value={"-" + fmt(totalFICA)} sub="/yr" green />
              {existFICASavings > 0 && <Row label="Existing spend FICA savings" value={"-" + fmt(existFICASavings)} sub="/yr" green />}
              <div className="border-t border-gray-200 pt-2"><Row label="Net employer cost" value={fmt(netCost)} sub="/yr" bold /></div>
              <Row label="Per employee" value={fmt(perEE)} sub="/mo" />
            </div>
          </div>

          {/* Cost breakdown donut + Cost vs Value chart */}
          {pkg.length > 0 && (() => {
            const catCosts = {};
            pkg.forEach(b => {
              const c = calcCost(b, hc, mi, t);
              if (c > 0) catCosts[b.cat] = (catCosts[b.cat] || 0) + c;
            });
            const donutData = Object.entries(catCosts).filter(([,v]) => v > 0).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value);
            // Top 6 cost-vs-value benefits
            const cvData = pkg.filter(b => !b.isIncentive && b.ev > 0).map(b => ({
              name: b.n.length > 18 ? b.n.substring(0,16) + "..." : b.n,
              cost: Math.round(calcCost(b, hc, mi, t) / Math.max(hc,1)),
              value: b.ev,
            })).sort((a,b) => (b.value/Math.max(b.cost,1)) - (a.value/Math.max(a.cost,1))).slice(0, 6);
            return (<>
              {donutData.length > 0 && (
                <div className="bg-white border border-gray-200 rounded-xl p-4">
                  <p className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">Cost by Category</p>
                  <div className="flex items-center gap-3">
                    <ResponsiveContainer width={110} height={110}>
                      <PieChart><Pie data={donutData} dataKey="value" innerRadius={30} outerRadius={50} paddingAngle={2} strokeWidth={0}>
                        {donutData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                      </Pie></PieChart>
                    </ResponsiveContainer>
                    <div className="flex-1 space-y-1">
                      {donutData.map((d, i) => (
                        <div key={d.name} className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} /><span className="text-gray-600">{d.name}</span></div>
                          <span className="font-semibold text-gray-800">{fmt(d.value)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              {cvData.length > 0 && (
                <div className="bg-white border border-gray-200 rounded-xl p-4">
                  <p className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">Employer Cost vs Employee Value (per EE)</p>
                  <p className="text-xs text-gray-400 mb-3">Benefits where employee value far exceeds cost deliver the highest ROI.</p>
                  <ResponsiveContainer width="100%" height={cvData.length * 36 + 20}>
                    <BarChart data={cvData} layout="vertical" margin={{left:0,right:10,top:0,bottom:0}} barGap={1}>
                      <XAxis type="number" tick={{fontSize:10}} tickFormatter={v => "$"+v} />
                      <YAxis type="category" dataKey="name" width={100} tick={{fontSize:10}} />
                      <Tooltip formatter={(v) => "$"+v.toLocaleString()} />
                      <Bar dataKey="cost" fill="#DC2626" name="Employer Cost/EE/yr" barSize={12} radius={[0,3,3,0]} />
                      <Bar dataKey="value" fill={G} name="Employee Value/yr" barSize={12} radius={[0,3,3,0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </>);
          })()}
          <div className="rounded-xl p-5" style={{ background: T }}>
            <p className="text-xs text-gray-400 uppercase tracking-wider font-semibold mb-3">What Employees See (by cohort)</p>
            {cohortValues.map(cv => (
              <div key={cv.id} className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-300">{cv.icon} {cv.name}</span>
                <span className="text-sm font-bold text-white">{fmt(cv.value)}<span className="text-xs text-gray-500 font-normal ml-1">/yr</span></span>
              </div>
            ))}
            <div className="mt-3 pt-3 border-t border-gray-700">
              <div className="flex justify-between"><span className="text-xs text-gray-500">Average across cohorts</span><span className="text-sm font-bold" style={{ color: A }}>{fmt(totalEV)}/yr</span></div>
              <p className="text-xs text-gray-600 mt-1">= {mi ? Math.round(totalEV / mi * 100) : 0}% on top of {fmt(mi)} salary</p>
            </div>
          </div>

          {/* ─── EMPLOYEE STORY: Before & After ─── */}
          {pkg.length > 2 && (
            <details className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <summary className="p-4 cursor-pointer flex items-center justify-between hover:bg-gray-50">
                <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider">Employee Impact Story</span>
                <span className="text-xs text-gray-400">Expand</span>
              </summary>
              <div className="px-4 pb-4">
                {(() => {
                  // Build a concrete before/after for an employee at the median wage
                  const annualPay = mi;
                  const monthlyGross = Math.round(annualPay / 12);
                  const fedTaxRate = annualPay < 35000 ? 0.12 : annualPay < 55000 ? 0.22 : 0.24;
                  const stateTaxRate = 0.055; // Maine marginal
                  const ficaRate = 0.0765;
                  const totalTaxRate = fedTaxRate + stateTaxRate + ficaRate;
                  const monthlyTakeHome = Math.round(monthlyGross * (1 - totalTaxRate));

                  // Pre-tax deductions from selected benefits
                  const preTaxMonthly = [];
                  if (selected.has(7)) preTaxMonthly.push({ label: "Health insurance premium", amt: 200 });
                  else if (selected.has(8)) preTaxMonthly.push({ label: "Health reimbursement", amt: 150 });
                  if (selected.has(4)) preTaxMonthly.push({ label: "HSA contribution", amt: 100 });
                  if (selected.has(5)) preTaxMonthly.push({ label: "Healthcare FSA", amt: 100 });
                  if (selected.has(6)) preTaxMonthly.push({ label: "Dependent care FSA", amt: 200 });
                  if (selected.has(14)) preTaxMonthly.push({ label: "Transit/parking", amt: 75 });
                  if (selected.has(2) || selected.has(3) || selected.has(21)) preTaxMonthly.push({ label: "Retirement contribution", amt: Math.round(annualPay * 0.04 / 12) });

                  const totalPreTax = preTaxMonthly.reduce((s, d) => s + d.amt, 0);
                  const taxSavedMonthly = Math.round(totalPreTax * totalTaxRate);
                  const newTakeHome = monthlyTakeHome - totalPreTax + taxSavedMonthly;
                  const takeHomeDiff = newTakeHome - monthlyTakeHome;

                  // Employer-funded value (not deducted from paycheck)
                  const employerFunded = [];
                  if (selected.has(9)) employerFunded.push({ label: "Life insurance ($50K)", amt: 50 });
                  if (selected.has(4)) employerFunded.push({ label: "HSA employer seed", amt: Math.round(500/12) });
                  if (selected.has(22)) employerFunded.push({ label: "EAP counseling access", amt: 67 });
                  if (selected.has(13)) employerFunded.push({ label: "Student loan/tuition assistance", amt: Math.round(5250/12) });
                  if (selected.has(10)) employerFunded.push({ label: "Disability coverage", amt: 100 });
                  if (selected.has(11)) employerFunded.push({ label: "Paid family/medical leave", amt: 167 });
                  if (selected.has(6)) employerFunded.push({ label: "DCFSA employer seed", amt: Math.round(500/12) });

                  const totalEmployerMonthly = employerFunded.reduce((s, d) => s + d.amt, 0);

                  const roleName = ind?.cohorts?.includes("young-hourly") ? "a front-line worker" :
                    ind?.cohorts?.includes("trades") ? "a skilled tradesperson" :
                    ind?.cohorts?.includes("healthcare") ? "a healthcare worker" :
                    "an employee";

                  return (
                    <div className="space-y-3">
                      <p className="text-xs text-gray-500">Here's what your benefits package means for {roleName} earning {fmt(annualPay)}/year.</p>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-gray-100 rounded-lg p-3 text-center">
                          <p className="text-xs text-gray-400 uppercase font-semibold">Before Benefits</p>
                          <p className="text-xl font-bold text-gray-700 mt-1">{fmt(monthlyTakeHome)}</p>
                          <p className="text-xs text-gray-400">monthly take-home</p>
                        </div>
                        <div className="rounded-lg p-3 text-center" style={{background: T}}>
                          <p className="text-xs text-gray-400 uppercase font-semibold">After Benefits</p>
                          <p className="text-xl font-bold text-white mt-1">{fmt(newTakeHome)}</p>
                          <p className="text-xs text-gray-400">take-home {takeHomeDiff >= 0 ? "(+)" : ""}{takeHomeDiff !== 0 ? ` + ${fmt(totalEmployerMonthly)}/mo in employer-funded value` : ""}</p>
                        </div>
                      </div>

                      {preTaxMonthly.length > 0 && (
                        <div>
                          <p className="text-xs font-bold text-gray-700 mb-1">Pre-tax paycheck deductions</p>
                          {preTaxMonthly.map((d, i) => (
                            <div key={i} className="flex justify-between text-xs py-0.5"><span className="text-gray-600">{d.label}</span><span className="text-gray-500">-{fmt(d.amt)}/mo</span></div>
                          ))}
                          <div className="flex justify-between text-xs py-0.5 border-t border-gray-200 mt-1 pt-1">
                            <span className="font-semibold text-teal-700">Tax savings from pre-tax deductions</span>
                            <span className="font-bold text-teal-700">+{fmt(taxSavedMonthly)}/mo</span>
                          </div>
                          <p className="text-xs text-gray-400 mt-1">Every dollar deducted pre-tax saves {Math.round(totalTaxRate * 100)} cents in federal ({Math.round(fedTaxRate*100)}%), state ({Math.round(stateTaxRate*100)}%), and FICA ({Math.round(ficaRate*100)}%) taxes.</p>
                        </div>
                      )}

                      {employerFunded.length > 0 && (
                        <div>
                          <p className="text-xs font-bold text-gray-700 mb-1">Employer-funded benefits (no paycheck deduction)</p>
                          {employerFunded.map((d, i) => (
                            <div key={i} className="flex justify-between text-xs py-0.5"><span className="text-gray-600">{d.label}</span><span className="font-medium" style={{color:G}}>+{fmt(d.amt)}/mo value</span></div>
                          ))}
                        </div>
                      )}

                      <div className="bg-blue-50 rounded-lg p-3">
                        <p className="text-xs text-blue-800"><strong>Total compensation impact:</strong> {roleName} earning {fmt(annualPay)} receives an additional {fmt((totalEmployerMonthly + taxSavedMonthly) * 12)}/year in benefits value and tax savings. That's a {Math.round((totalEmployerMonthly + taxSavedMonthly) * 12 / annualPay * 100)}% increase in total compensation at a fraction of what an equivalent raise would cost.</p>
                      </div>
                      <p className="text-xs text-gray-400">This example uses typical contribution amounts. Actual values depend on employee elections and plan design.</p>
                    </div>
                  );
                })()}
              </div>
            </details>
          )}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
            <p className="text-xs font-semibold text-amber-800 uppercase tracking-wider mb-1">Retention ROI</p>
            <p className="text-sm text-amber-900">Reducing {tr}% turnover by 10% saves <strong>{fmt(turnSave)}/yr</strong>.</p>
            <p className="text-xs text-amber-700 mt-1">Net cost of {fmt(netCost)} is <strong>{netCost > 0 ? (turnSave / netCost).toFixed(1) : "\u221E"}x</strong> covered.</p>
          </div>

          {/* ─── CFO FINANCIAL ANALYSIS ─── */}
          {pkg.length > 0 && (
            <details className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <summary className="p-4 cursor-pointer flex items-center justify-between hover:bg-gray-50">
                <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider">CFO Financial Analysis</span>
                <span className="text-xs text-gray-400">Expand</span>
              </summary>
              <div className="px-4 pb-4 space-y-4">
                {(() => {
                  // Tax deduction value (21% C-corp rate as default)
                  const taxRate = org.entityType === "nonprofit" ? 0 : 0.21;
                  const taxDeduction = Math.round(totalCost * taxRate);
                  const allInNet = netCost - taxDeduction;

                  // Benefits vs raises comparison
                  const raiseEquiv = Math.round(totalEV); // what employees perceive
                  const raiseCostPerEE = Math.round(raiseEquiv * 1.0765); // raise + employer FICA
                  const raiseTotalCost = raiseCostPerEE * hc;
                  const benefitTotalCost = totalCost;
                  const savingsVsRaises = raiseTotalCost - benefitTotalCost;

                  // Cost of inaction - aggregate penalty exposure
                  let penaltyExposure = 0;
                  const penaltyItems = [];
                  if (hc >= 5 && !selected.has(27) && !selected.has(2) && !selected.has(3) && !selected.has(21) && !(org.existingBenefits||[]).includes("retirement") && !(org.existingBenefits||[]).includes("merit_registered")) {
                    const meritPen = hc * 100; // worst case penalty
                    penaltyExposure += meritPen;
                    penaltyItems.push({ label: "MERIT non-compliance", amt: meritPen, note: "$100/EE (2027+ rate)" });
                  }
                  if (hc >= 50 && !(org.existingBenefits||[]).includes("health") && !selected.has(7)) {
                    const acaPen = (hc - 30) * 2970; // ACA 4980H(a) penalty
                    penaltyExposure += acaPen;
                    penaltyItems.push({ label: "ACA employer mandate (4980H)", amt: acaPen, note: "$2,970 x (FTEs - 30)" });
                  }
                  // Turnover cost of inaction
                  const turnCostMult = ind?.physicalRisk ? 0.5 : (mi > 55000 ? 0.75 : 0.33);
                  const annualTurnoverCost = Math.round(hc * mi * turnCostMult * tr / 100);
                  const turnoverReduction = Math.round(annualTurnoverCost * 0.1);

                  return (<>
                    {/* Tax deduction */}
                    {taxRate > 0 && (
                      <div>
                        <p className="text-xs font-bold text-gray-700 mb-1">Federal Tax Deduction Value</p>
                        <div className="bg-gray-50 rounded-lg p-3">
                          <div className="flex justify-between text-xs mb-1"><span className="text-gray-600">Gross benefits cost</span><span className="font-semibold">{fmt(totalCost)}</span></div>
                          <div className="flex justify-between text-xs mb-1"><span className="text-gray-600">x {Math.round(taxRate*100)}% corporate tax rate</span><span className="font-semibold" style={{color:G}}>-{fmt(taxDeduction)}</span></div>
                          <div className="flex justify-between text-xs mb-1"><span className="text-gray-600">FICA savings</span><span className="font-semibold" style={{color:G}}>-{fmt(totalFICA)}</span></div>
                          <div className="flex justify-between text-xs pt-1 border-t border-gray-200"><span className="font-bold text-gray-800">True all-in cost</span><span className="font-bold text-gray-800">{fmt(allInNet)}/yr</span></div>
                          <p className="text-xs text-gray-400 mt-1">{fmt(Math.round(allInNet/Math.max(hc,1)/12))}/EE/month after tax deduction + FICA</p>
                        </div>
                      </div>
                    )}

                    {/* Benefits vs raises */}
                    <div>
                      <p className="text-xs font-bold text-gray-700 mb-1">Benefits vs. Equivalent Raises</p>
                      <div className="bg-blue-50 rounded-lg p-3">
                        <div className="flex justify-between text-xs mb-1"><span className="text-blue-700">To deliver {fmt(totalEV)}/EE in value via raises</span><span className="font-semibold text-blue-800">{fmt(raiseTotalCost)}/yr</span></div>
                        <div className="flex justify-between text-xs mb-1"><span className="text-blue-700">This benefits package costs</span><span className="font-semibold text-blue-800">{fmt(benefitTotalCost)}/yr</span></div>
                        <div className="flex justify-between text-xs pt-1 border-t border-blue-200"><span className="font-bold text-blue-900">Benefits save the company</span><span className="font-bold" style={{color:G}}>{fmt(savingsVsRaises)}/yr</span></div>
                        <p className="text-xs text-blue-600 mt-1">Raises cost more because they carry FICA (7.65%) and the employee loses ~25% to income tax. Pre-tax benefits deliver full value at lower employer cost.</p>
                      </div>
                    </div>

                    {/* Cost of inaction */}
                    {(penaltyItems.length > 0 || turnoverReduction > 0) && (
                      <div>
                        <p className="text-xs font-bold text-gray-700 mb-1">Cost of Inaction</p>
                        <div className="bg-red-50 rounded-lg p-3 space-y-1">
                          {penaltyItems.map((p, i) => (
                            <div key={i} className="flex justify-between text-xs"><span className="text-red-700">{p.label} <span className="text-red-400">({p.note})</span></span><span className="font-semibold text-red-800">{fmt(p.amt)}/yr</span></div>
                          ))}
                          <div className="flex justify-between text-xs"><span className="text-red-700">Estimated annual turnover cost</span><span className="font-semibold text-red-800">{fmt(annualTurnoverCost)}/yr</span></div>
                          <div className="flex justify-between text-xs pt-1 border-t border-red-200"><span className="font-bold text-red-900">Total exposure</span><span className="font-bold text-red-900">{fmt(penaltyExposure + annualTurnoverCost)}/yr</span></div>
                          <p className="text-xs text-red-600 mt-1">Turnover cost uses {Math.round(turnCostMult*100)}% of salary per separation ({ind?.physicalRisk ? "higher for physical-risk industries" : mi > 55000 ? "higher for professional roles" : "BLS average"}). A 10% reduction saves {fmt(turnoverReduction)}/yr.</p>
                        </div>
                      </div>
                    )}
                  </>);
                })()}
              </div>
            </details>
          )}

          {/* ─── NEXT BEST BENEFIT ─── */}
          {(() => {
            const unselected = B.filter(b => !selected.has(b.id) && !b.isIncentive && b.ev > 0);
            const scored = unselected.map(b => ({ ...b, score: scoreROI(b, hc, mi, org.sector) })).sort((a, b) => b.score - a.score);
            const next = scored[0];
            if (!next) return null;
            const nextCost = calcCost(next, hc, mi, t) - calcFICA(next, hc);
            const reasons = [];
            if (ind?.benefitWeights?.[next.id] >= 1.3) reasons.push(`recommended for ${org.sector}`);
            if (next.ai >= 5) reasons.push("highest ALICE impact");
            if (nextCost <= 0 || (hc > 0 && nextCost / hc / 12 < 10)) reasons.push("under $10/EE/month");
            const challengeMatch = CHALLENGES.filter(c => challenges.includes(c.id) && c.bids.includes(next.id));
            if (challengeMatch.length > 0) reasons.push(`addresses: ${challengeMatch.map(c => c.label.toLowerCase()).join(", ")}`);
            return (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <p className="text-xs font-semibold text-blue-800 uppercase tracking-wider mb-2">Next Best Benefit to Add</p>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold bg-blue-200 text-blue-800 flex-shrink-0">+1</div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-blue-900">{next.n}</p>
                    <p className="text-xs text-blue-700 mt-0.5">{next.desc}</p>
                    <p className="text-xs text-blue-600 mt-1">{nextCost > 0 ? fmt(nextCost) + "/yr" : "No direct cost"}{reasons.length > 0 ? " | " + reasons.join(" | ") : ""}</p>
                    <button onClick={() => toggleB(next.id)} className="mt-2 px-3 py-1.5 rounded-lg text-xs font-semibold text-white" style={{ background: "#2563EB" }}>Add to Package</button>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ─── BUDGET PRIORITY (only if budget is set) ─── */}
          {budget > 0 && pkg.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">Budget Prioritization</p>
              {(() => {
                const prioritized = pkg.filter(b => !b.isIncentive).map(b => ({
                  ...b,
                  net: calcCost(b, hc, mi, t) - calcFICA(b, hc),
                  roiScore: scoreROI(b, hc, mi, org.sector),
                })).sort((a, b) => b.roiScore - a.roiScore);
                let runningCost = 0;
                const aboveLine = [], belowLine = [];
                prioritized.forEach(b => {
                  runningCost += Math.max(b.net, 0);
                  if (runningCost <= budget) aboveLine.push(b);
                  else belowLine.push(b);
                });
                return (
                  <div className="space-y-2">
                    {aboveLine.length > 0 && <div>
                      <p className="text-xs font-semibold text-teal-700 mb-1">Within budget ({aboveLine.length} benefits)</p>
                      {aboveLine.map(b => <div key={b.id} className="flex justify-between text-xs py-0.5"><span className="text-gray-700">{b.n}</span><span className="text-gray-500">{b.net > 0 ? fmt(b.net) : "Mandatory"}</span></div>)}
                    </div>}
                    {belowLine.length > 0 && <div className="border-t border-dashed border-gray-300 pt-2">
                      <p className="text-xs font-semibold text-amber-600 mb-1">Over budget - add next year ({belowLine.length})</p>
                      {belowLine.map(b => <div key={b.id} className="flex justify-between text-xs py-0.5 text-gray-400"><span>{b.n}</span><span>{b.net > 0 ? fmt(b.net) : "Mandatory"}</span></div>)}
                    </div>}
                  </div>
                );
              })()}
            </div>
          )}

          {/* ─── MULTI-YEAR PHASING ─── */}
          {pkg.length >= 4 && (
            <details className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <summary className="p-4 cursor-pointer flex items-center justify-between hover:bg-gray-50">
                <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider">Multi-Year Implementation Path</span>
                <span className="text-xs text-gray-400">Expand</span>
              </summary>
              <div className="px-4 pb-4">
                {(() => {
                  // Year 1: mandates + foundation + highest ROI
                  // Year 2: core voluntary benefits
                  // Year 3: differentiation + incentives
                  const y1Ids = new Set(), y2Ids = new Set(), y3Ids = new Set();
                  const pkgSorted = pkg.filter(b => !b.isIncentive).sort((a, b) => scoreROI(b, hc, mi, org.sector) - scoreROI(a, hc, mi, org.sector));
                  pkgSorted.forEach((b, i) => {
                    if (b.maine === "MANDATE" || b.starter || b.id === 1) y1Ids.add(b.id);
                    else if (i < pkgSorted.length * 0.6) y2Ids.add(b.id);
                    else y3Ids.add(b.id);
                  });
                  // Move any year 2 items that depend on year 1 items
                  pkg.filter(b => b.isIncentive).forEach(b => y3Ids.add(b.id));
                  const years = [
                    { label: "Year 1: Foundation & Mandates", ids: y1Ids, color: "#C53030" },
                    { label: "Year 2: Core Voluntary Benefits", ids: y2Ids, color: A },
                    { label: "Year 3: Differentiation & Credits", ids: y3Ids, color: G },
                  ].filter(y => y.ids.size > 0);
                  return (
                    <div className="space-y-3">
                      {(() => { let cumulative = 0; return years.map(y => {
                        const yBenefits = pkg.filter(b => y.ids.has(b.id));
                        const yCost = yBenefits.reduce((s, b) => s + Math.max(calcCost(b, hc, mi, t) - calcFICA(b, hc), 0), 0);
                        cumulative += yCost;
                        return (
                          <div key={y.label}>
                            <div className="flex items-center justify-between mb-1">
                              <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full" style={{ background: y.color }} /><span className="text-xs font-bold" style={{ color: y.color }}>{y.label}</span></div>
                              <div className="text-right"><span className="text-xs text-gray-500">{fmt(yCost)}/yr</span><span className="text-xs text-gray-400 ml-2">({fmt(cumulative)} cumulative)</span></div>
                            </div>
                            <div className="ml-5">{yBenefits.map(b => <div key={b.id} className="text-xs text-gray-600 py-0.5">{b.n}</div>)}</div>
                          </div>
                        );
                      }); })()}
                      <p className="text-xs text-gray-400 mt-1">Year 1 covers compliance and highest-ROI items. Year 2 adds core voluntary benefits. Year 3 layers in differentiation and Maine tax credits.</p>
                    </div>
                  );
                })()}
              </div>
            </details>
          )}

          {/* ─── ENROLLMENT STRATEGY ─── */}
          {pkg.length > 0 && (
            <details className="bg-white border border-gray-200 rounded-xl overflow-hidden" open={hc <= 50 && aliceLevel === "High"}>
              <summary className="p-4 cursor-pointer flex items-center justify-between hover:bg-gray-50">
                <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider">Enrollment & Communication Strategy</span>
                <span className="text-xs text-gray-400">Expand</span>
              </summary>
              <div className="px-4 pb-4 space-y-3">
                {(() => {
                  const hourlyPct = Number(org.pctHourly) || 50;
                  const tenure = Number(org.avgTenure) || 0;
                  const tips = [];

                  // Auto-enrollment recommendations
                  if (selected.has(2) || selected.has(3)) tips.push({ icon: "\u{1F504}", title: "Auto-enroll retirement at 3-6%", desc: "SECURE 2.0 requires auto-enrollment for new plans. Even for existing plans, auto-enrollment at 3% with 1%/yr escalation dramatically increases participation. Employees can opt out but most don't." });
                  if (selected.has(28)) tips.push({ icon: "\u{1F4B0}", title: "Auto-enroll emergency savings", desc: "The PLESA auto-enrolls non-HCEs at up to 3% of pay. This is the gateway for ALICE workers who won't voluntarily elect retirement savings but will save if it's liquid and accessible." });

                  // Hourly workforce
                  if (hourlyPct >= 50) {
                    tips.push({ icon: "\u{1F3ED}", title: "In-person enrollment during shifts", desc: "Don't rely on emails or portals for hourly workers. Schedule 20-minute group sessions during each shift, on the clock, with paper enrollment forms available. Follow up individually with non-responders." });
                    tips.push({ icon: "\u{1F4CB}", title: "Simplify elections", desc: "For workforces with 50%+ hourly employees, limit the number of choices. Instead of presenting 8 FSA/HSA/DCFSA options, present two packages: 'Basic' and 'Full.' Decision fatigue causes ALICE workers to elect nothing." });
                  }

                  // ALICE-specific
                  if (aliceLevel === "High") {
                    tips.push({ icon: "\u{1F4AC}", title: "Lead with take-home pay impact", desc: "Don't lead with 'tax advantages.' Lead with 'this saves you $X per paycheck.' For a $35K employee, pre-tax health premiums save ~$50/month. Show the paycheck comparison." });
                    tips.push({ icon: "\u{1F6AB}", title: "Remove barriers to enrollment", desc: "Waive waiting periods where possible. Offer employer-seeded accounts (HSA, DCFSA) so employees don't need cash upfront. Provide benefits navigation support through EAP or financial coaching." });
                  }

                  // New Mainers
                  if (ind?.cohorts?.includes("new-mainers")) {
                    tips.push({ icon: "\u{1F30D}", title: "Multilingual enrollment materials", desc: "Maine's immigrant workforce is growing. Provide enrollment materials in French, Somali, Arabic, and Portuguese (the most common languages after English in Maine). Use interpreters for enrollment meetings." });
                  }

                  // Tenure-based
                  if (tenure > 0 && tenure < 2) {
                    tips.push({ icon: "\u26A1", title: "Onboarding-day enrollment", desc: "With short average tenure, benefits enrollment should happen on day one, not after a 60-day waiting period. Every day of delay is a day an employee might leave before experiencing the value of your benefits." });
                  }
                  if (tenure >= 5) {
                    tips.push({ icon: "\u{1F4C8}", title: "Annual benefits review meetings", desc: "Long-tenured employees often don't revisit their elections. Schedule annual 15-minute check-ins to ensure they're maximizing HSA contributions, catch-up provisions, and life insurance coverage as their situations change." });
                  }

                  // General
                  tips.push({ icon: "\u{1F4CA}", title: "Measure what matters", desc: "Track enrollment rates by benefit, demographics, and location. If your 401(k) has 90% participation among salaried workers but 30% among hourly, that's an access problem to solve. Review quarterly." });

                  return tips.map((tip, i) => (
                    <div key={i} className="flex gap-3">
                      <span className="text-lg flex-shrink-0">{tip.icon}</span>
                      <div>
                        <p className="text-xs font-bold text-gray-900">{tip.title}</p>
                        <p className="text-xs text-gray-600 mt-0.5">{tip.desc}</p>
                      </div>
                    </div>
                  ));
                })()}
                <div className="border-t border-gray-200 pt-3 mt-3">
                  <p className="text-xs font-bold text-gray-700 mb-2">ALICE Employer Toolkit Resources</p>
                  <div className="space-y-1.5">
                    <a href="https://www.unitedwayofsouthernmaine.org" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-xs text-teal-700 hover:text-teal-900"><span>{"\u{1F4CB}"}</span><span className="underline">ALICE Employer Pledge Card</span><span className="text-teal-400">{"\u2197"}</span></a>
                    <a href="https://www.unitedforalice.org/maine" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-xs text-teal-700 hover:text-teal-900"><span>{"\u{1F4CA}"}</span><span className="underline">United For ALICE Maine Data Dashboard</span><span className="text-teal-400">{"\u2197"}</span></a>
                    <a href="https://www.unitedforalice.org/employer-resources" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-xs text-teal-700 hover:text-teal-900"><span>{"\u{1F4E6}"}</span><span className="underline">ALICE Employer Communication Templates</span><span className="text-teal-400">{"\u2197"}</span></a>
                    <a href="https://lebelharriman.com" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-xs text-teal-700 hover:text-teal-900"><span>{"\u{1F91D}"}</span><span className="underline">Lebel & Harriman: Schedule a Benefits Review</span><span className="text-teal-400">{"\u2197"}</span></a>
                  </div>
                  <p className="text-xs text-gray-400 mt-2">This tool is a companion to the ALICE Employer Toolkit developed by United Way of Southern Maine.</p>
                </div>
              </div>
            </details>
          )}

          {/* Personalized compliance calendar (NEW) */}
          {personalCal.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">Your Compliance Dates</p>
              <div className="space-y-1.5">{personalCal.slice(0, 5).map((c, i) => (
                <div key={i} className="flex gap-2 text-xs">
                  <span className={cx("font-bold w-16 flex-shrink-0", c.l === "high" ? "text-red-600" : "text-teal-700")}>{c.d}</span>
                  <span className={cx(c.l === "high" ? "text-red-700 font-semibold" : "text-gray-600")}>{c.r}</span>
                </div>
              ))}</div>
              {personalCal.length > 5 && <button onClick={() => onNavigate("calendar")} className="text-xs text-teal-600 mt-2 underline">+{personalCal.length - 5} more. View full Compliance Guide.</button>}
            </div>
          )}

          {/* Primary actions */}
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => setShowExport(true)} className="py-3 rounded-lg text-xs font-semibold text-white" style={{ background: T }}>Export Summary</button>
            <button onClick={() => setShowContact(true)} className="py-3 rounded-lg text-xs font-semibold text-white" style={{ background: A }}>Talk to an Advisor</button>
          </div>
          {/* Secondary actions */}
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => { setShowSave(true); }} className="py-2 rounded-lg text-xs font-medium border border-gray-300 text-gray-600 hover:bg-gray-50">Save Package</button>
            <button onClick={() => setShowCompare(true)} className="py-2 rounded-lg text-xs font-medium border border-gray-300 text-gray-600 hover:bg-gray-50">Compare Scenarios</button>
            <button onClick={() => setShowRoadmap(true)} className="py-2 rounded-lg text-xs font-medium border border-gray-300 text-gray-600 hover:bg-gray-50">Implementation Plan</button>
            <button onClick={openEmpSummary} className="py-2 rounded-lg text-xs font-medium border border-gray-300 text-gray-600 hover:bg-gray-50">Employee Summary</button>
          </div>

          {/* Benchmarking */}
          {ind && (
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">How You Compare</p>
              {(() => {
                const avgBenefitsCount = {Manufacturing:8,Healthcare:9,"Hospitality/Tourism":5,Retail:5,"Construction/Trades":7,"Nonprofit/Education":7,"Professional Services":10,Technology:11,Other:7};
                const avgPerEE = {Manufacturing:150,Healthcare:180,"Hospitality/Tourism":80,Retail:70,"Construction/Trades":160,"Nonprofit/Education":120,"Professional Services":220,Technology:280,Other:130};
                const typCount = avgBenefitsCount[org.sector] || 7;
                const typCost = avgPerEE[org.sector] || 130;
                const yourCount = selected.size;
                const countPct = Math.round((yourCount / typCount) * 100);
                const costPct = perEE > 0 ? Math.round((perEE / typCost) * 100) : 0;
                return (
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between text-xs mb-1"><span className="text-gray-500">Benefits offered vs {org.sector} avg ({typCount})</span><span className={cx("font-bold", countPct >= 100 ? "text-teal-700" : "text-amber-600")}>{yourCount} ({countPct >= 100 ? "above avg" : "below avg"})</span></div>
                      <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden"><div className="h-full bg-teal-500 rounded-full" style={{ width: `${Math.min(countPct, 150) / 1.5}%` }} /></div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1"><span className="text-gray-500">Cost/EE/mo vs {org.sector} avg ({fmt(typCost)})</span><span className={cx("font-bold", costPct <= 110 ? "text-teal-700" : "text-amber-600")}>{fmt(perEE)}</span></div>
                      <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden"><div className="h-full bg-amber-500 rounded-full" style={{ width: `${Math.min(costPct, 150) / 1.5}%` }} /></div>
                    </div>
                    <p className="text-xs text-gray-400">{countPct >= 100 && costPct <= 120 ? "Strong position: above-average coverage at reasonable cost." : countPct < 80 ? "Opportunity to add benefits. You're offering fewer than typical for your industry." : costPct > 130 ? "Premium investment. Make sure employees know the value of what you're providing." : "Solid package. In line with industry norms."}</p>
                    <p className="text-xs text-gray-300 mt-2 italic">Benchmarks are illustrative estimates based on BLS, SHRM, and Mercer national survey data. Contact Lebel & Harriman for Maine-specific benchmarking.</p>
                  </div>
                );
              })()}
            </div>
          )}

        </div></div>
      </div>

      {/* ═══ EXPORT SUMMARY - generates PDF-ready page ═══ */}
      {showExport && (() => {
        const generatePDF = () => {
          const benefitRows = pkg.map(b => `<tr><td style="padding:6px 8px;border-bottom:1px solid #eee;font-size:11px;">${b.n}${b.maine ? ' <span style="background:#276749;color:white;padding:1px 5px;border-radius:3px;font-size:9px;">' + (typeof b.maine === "string" ? b.maine : "ME") + '</span>' : ''}</td><td style="padding:6px 8px;border-bottom:1px solid #eee;font-size:11px;text-align:right;">${b.isIncentive ? "Tax Credit" : b.maine === "MANDATE" ? "Mandatory" : fmt(calcCost(b, hc, mi, t) - calcFICA(b, hc))}</td><td style="padding:6px 8px;border-bottom:1px solid #eee;font-size:11px;text-align:center;">${b.cx}</td></tr>`).join("");
          const cohortRows = cohortValues.map(cv => `<tr><td style="padding:4px 8px;font-size:11px;">${cv.icon} ${cv.name}</td><td style="padding:4px 8px;font-size:11px;text-align:right;font-weight:600;">${fmt(cv.value)}/yr</td></tr>`).join("");
          const calRows = personalCal.slice(0, 8).map(c => `<tr><td style="padding:3px 8px;font-size:10px;font-weight:600;width:80px;color:${c.l==="high"?"#C53030":"#1A6B5A"}">${c.d}</td><td style="padding:3px 8px;font-size:10px;">${c.r}</td></tr>`).join("");

          // Build CFO section
          const taxDed = Math.round(totalCost * 0.21);
          const allInCost = Math.round(netCost - taxDed);
          const raiseTotal = Math.round(totalEV * 1.0765 * hc);
          const savingsVsRaise = Math.round(raiseTotal - totalCost);
          const cfoSection = org.entityType !== "nonprofit"
            ? '<div style="background:#f0f4ff;border-radius:6px;padding:10px;margin-bottom:16px;display:grid;grid-template-columns:1fr 1fr;gap:10px;">'
              + '<div style="font-size:10px;"><strong>Tax Deduction Value:</strong> ' + fmt(taxDed) + ' (21% of ' + fmt(totalCost) + ' deductible expense). True all-in cost after FICA + tax: <strong>' + fmt(allInCost) + '/yr</strong>.</div>'
              + '<div style="font-size:10px;"><strong>Benefits vs. Raises:</strong> Delivering ' + fmt(totalEV) + '/EE via raises would cost ' + fmt(raiseTotal) + '/yr. This package costs ' + fmt(totalCost) + '/yr. <strong>Benefits save ' + fmt(savingsVsRaise) + '/yr</strong> while delivering the same employee value.</div>'
              + '</div>'
            : "";

          const html = `<!DOCTYPE html><html><head><title>Benefits Package - Executive Summary</title>
<style>
  @page { margin: 0.6in; size: letter; }
  body { font-family: Georgia, serif; color: #1a1a1a; margin: 0; padding: 0.6in; line-height: 1.4; }
  .header { text-align: center; border-bottom: 3px solid #0F2B3C; padding-bottom: 16px; margin-bottom: 20px; }
  .header h1 { font-size: 20px; color: #0F2B3C; margin: 0 0 4px 0; }
  .header p { font-size: 11px; color: #666; margin: 2px 0; }
  .metrics { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 10px; margin-bottom: 20px; }
  .metric { background: #f8f8f8; border-radius: 6px; padding: 12px; text-align: center; }
  .metric .label { font-size: 9px; color: #888; text-transform: uppercase; letter-spacing: 0.5px; }
  .metric .value { font-size: 20px; font-weight: 700; margin: 4px 0 2px; }
  .metric .sub { font-size: 9px; color: #999; }
  .section { margin-bottom: 16px; }
  .section h3 { font-size: 13px; color: #0F2B3C; border-bottom: 1px solid #ddd; padding-bottom: 4px; margin: 0 0 8px 0; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; font-size: 9px; color: #888; text-transform: uppercase; padding: 4px 8px; border-bottom: 2px solid #ddd; }
  .footer { margin-top: 20px; padding-top: 12px; border-top: 2px solid #0F2B3C; text-align: center; }
  .footer p { font-size: 9px; color: #888; margin: 2px 0; }
  .alice-bar { background: #0044AA; color: white; padding: 8px 12px; border-radius: 6px; font-size: 10px; margin-bottom: 16px; text-align: center; }
  .cta { background: #C6923A; color: white; padding: 10px; border-radius: 6px; text-align: center; margin-top: 16px; }
  .cta p { margin: 2px 0; }
  @media print { body { padding: 0; } }
</style></head><body>
<div class="header">
  <h1>Benefits Package Recommendation</h1>
  <p>${org.entityType ? org.entityType.charAt(0).toUpperCase() + org.entityType.slice(1) + " " : ""}${org.sector || "Maine"} Employer | ${hc} Employees | ${org.county ? org.county + " County" : "Maine"}</p>
  <p>Prepared ${new Date().toLocaleDateString("en-US", {year:"numeric",month:"long",day:"numeric"})} | Lebel & Harriman Retirement Advisors</p>
</div>

<div class="alice-bar">ALICE Likelihood: ${aliceLevel} (${aliceSource}) | ${selected.size} benefits selected | Median income: ${fmt(mi)}</div>

<div class="metrics">
  <div class="metric"><div class="label">Net Annual Cost</div><div class="value" style="color:#0F2B3C">${fmt(netCost)}</div><div class="sub">${fmt(perEE)}/EE/month</div></div>
  <div class="metric"><div class="label">FICA Savings</div><div class="value" style="color:#1A6B5A">${fmt(totalFICA)}</div><div class="sub">annual employer savings</div></div>
  <div class="metric"><div class="label">Employee Value</div><div class="value" style="color:#C6923A">${fmt(totalEV)}</div><div class="sub">per employee/year</div></div>
  <div class="metric"><div class="label">Retention ROI</div><div class="value" style="color:#C6923A">${fmt(turnSave)}</div><div class="sub">saved w/ 10% turnover reduction</div></div>
</div>

${cfoSection}

<div style="display:grid;grid-template-columns:3fr 2fr;gap:16px;">
  <div class="section">
    <h3>Selected Benefits (${selected.size})</h3>
    <table><thead><tr><th>Benefit</th><th style="text-align:right">Net Cost</th><th style="text-align:center">Complexity</th></tr></thead><tbody>${benefitRows}</tbody></table>
  </div>
  <div>
    ${cohortValues.length > 0 ? `<div class="section"><h3>Value by Employee Segment</h3><table>${cohortRows}</table></div>` : ""}
    ${personalCal.length > 0 ? `<div class="section"><h3>Key Compliance Dates</h3><table>${calRows}</table></div>` : ""}
  </div>
</div>

<div class="cta">
  <p style="font-size:12px;font-weight:700;">Ready to implement?</p>
  <p style="font-size:10px;">Contact Nate Moody, Senior Financial Advisor | Lebel & Harriman Retirement Advisors</p>
  <p style="font-size:10px;">lebelharriman.com | ALICE Employer Toolkit Companion</p>
</div>

<div class="footer">
  <p>This summary is for informational purposes only. Not tax, legal, or benefits advice. Actual costs depend on plan design, carrier selection, and employee participation.</p>
  <p>ALICE data: United Way of Southern Maine, United For ALICE. Benchmarks are illustrative estimates. Contact Lebel & Harriman for Maine-specific analysis.</p>
</div>
</body></html>`;

          const blob = new Blob([html], { type: "text/html" });
          const url = URL.createObjectURL(blob);
          const w = window.open(url, "_blank");
          if (w) {
            w.onload = () => { setTimeout(() => w.print(), 500); };
          }
        };
        return (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" onClick={() => setShowExport(false)}>
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md text-center p-8" onClick={e => e.stopPropagation()}>
              <div className="text-4xl mb-3">{"\u{1F4C4}"}</div>
              <h3 className="text-lg font-bold mb-2" style={{ fontFamily: "Georgia,serif" }}>Export Executive Summary</h3>
              <p className="text-sm text-gray-500 mb-6">Generates a formatted one-page summary you can save as PDF, email to your CFO, or bring to a board meeting.</p>
              <div className="space-y-3">
                <button onClick={() => { generatePDF(); setShowExport(false); }} className="w-full py-3 rounded-lg font-semibold text-white" style={{ background: T }}>Download as PDF</button>
                <p className="text-xs text-gray-400">Opens in a new tab optimized for print. Use "Save as PDF" in the print dialog.</p>
              </div>
              <button onClick={() => setShowExport(false)} className="mt-4 text-sm text-gray-400 hover:text-gray-600">Cancel</button>
            </div>
          </div>
        );
      })()}

      {/* ═══ IMPLEMENTATION ROADMAP MODAL ═══ */}
      {showRoadmap && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" onClick={() => setShowRoadmap(false)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-auto" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b flex justify-between"><h3 className="text-lg font-bold" style={{ fontFamily: "Georgia,serif" }}>90-Day Implementation Roadmap</h3><button onClick={() => setShowRoadmap(false)} className="text-gray-400 text-xl">&times;</button></div>
            <div className="p-6 space-y-4">
              {[
                { phase: "Week 1-2: Foundation", color: "#C53030", items: [
                  selected.has(27) && "Register at meritsaves.org (certify exemption if offering own plan)",
                  selected.has(1) && "Engage TPA to draft Section 125 plan document",
                  selected.has(11) && "Verify PFML registration and poster compliance",
                  "Audit current benefit offerings and identify gaps",
                ].filter(Boolean) },
                { phase: "Week 3-4: Core Benefits", color: A, items: [
                  (selected.has(2)||selected.has(21)||selected.has(3)) && `Select ${selected.has(21)?"SIMPLE IRA":selected.has(3)?"403(b)":"401(k)"} recordkeeper and design plan`,
                  selected.has(9) && "Obtain group term life quotes from 2-3 carriers",
                  selected.has(7) && "Review health plan options and carrier proposals",
                  selected.has(8) && "Set QSEHRA reimbursement amounts and select administrator",
                  selected.has(22) && "Select EAP vendor and set up employee access",
                ].filter(Boolean) },
                { phase: "Week 5-8: Layered Benefits", color: G, items: [
                  selected.has(4) && "Set up HSA custodian and determine employer seed amount",
                  selected.has(10) && "Review STD/LTD structure and coordinate with PFML",
                  selected.has(6) && "Configure DCFSA with employer seed contribution",
                  selected.has(13) && "Draft Section 127 plan document for tuition/loan repayment",
                  selected.has(14) && "Set up commuter benefits administration",
                  selected.has(15) && "Schedule financial coaching program launch",
                  selected.has(16) && "Design income advance program (contact Rhino Foods Foundation)",
                  selected.has(28) && "Configure PLESA (emergency savings) with recordkeeper. Set auto-enrollment rate.",
                  selected.has(29) && "Activate student loan matching. Create employee certification form.",
                ].filter(Boolean) },
                { phase: "Week 9-12: Communication & Launch", color: T, items: [
                  "Draft plain-language benefits guide for employees",
                  (Number(org.pctHourly) >= 50) ? "Schedule in-person enrollment meetings during shifts (critical for hourly workforce)" : "Schedule enrollment meetings (virtual + in-person options)",
                  "Train managers on new benefits and leave policies",
                  "Set up payroll integrations for all pre-tax deductions",
                  "Distribute Maine SLRTC worksheets (if Sec 127 offered)",
                  selected.has(20) && "Submit ETIF 'But For' letter to DECD (if growing)",
                  (Number(org.avgTenure) > 0 && Number(org.avgTenure) < 2) && "Short tenure workforce: emphasize immediate-value benefits (emergency fund, EAP, commuter) in onboarding materials",
                  (Number(org.avgTenure) >= 5) && "Experienced workforce: highlight retirement catch-up provisions, HSA investment potential, and long-term disability in communications",
                ].filter(Boolean) },
              ].filter(p => p.items.length > 0).map((phase, i) => (
                <div key={i}>
                  <div className="flex items-center gap-2 mb-2"><div className="w-3 h-3 rounded-full" style={{ background: phase.color }} /><h4 className="text-sm font-bold" style={{ color: phase.color }}>{phase.phase}</h4></div>
                  <div className="ml-5 space-y-1.5">{phase.items.map((item, j) => <div key={j} className="flex gap-2 text-sm text-gray-700"><span className="text-gray-400 flex-shrink-0">{j + 1}.</span><span>{item}</span></div>)}</div>
                </div>
              ))}
              <Tip>This roadmap is sequenced by dependency: Section 125 must be in place before any pre-tax elections. Retirement plan selection should happen before ETIF application (ETIF requires ERISA plan). Communication happens last so you can present the complete package.</Tip>
            </div>
          </div>
        </div>
      )}

      {/* ═══ EMPLOYEE SUMMARY MODAL ═══ */}
      {showEmpSummary && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" onClick={() => setShowEmpSummary(false)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-auto" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b flex justify-between items-center"><h3 className="text-lg font-bold" style={{ fontFamily: "Georgia,serif" }}>Employee Benefits Summary</h3><div className="flex gap-2"><button onClick={() => window.print()} className="px-3 py-1.5 text-xs rounded-lg text-white" style={{ background: T }}>Print</button><button onClick={() => setShowEmpSummary(false)} className="text-gray-400 text-xl">&times;</button></div></div>
            <div className="p-6">
              <p className="text-xs text-gray-500 mb-4">Select a cohort to generate a plain-language summary you can share with employees in that group.</p>
              <div className="flex gap-2 flex-wrap mb-6">{COHORTS.filter(co => (ind?.cohorts || []).includes(co.id) || cohortValues.find(cv => cv.id === co.id)).map(co => (
                <button key={co.id} onClick={() => setEmpCohort(co.id)} className={cx("px-3 py-2 rounded-lg text-xs font-medium border", empCohort === co.id ? "border-teal-600 bg-teal-50 text-teal-800" : "border-gray-200 text-gray-600")}>{co.icon} {co.name}</button>
              ))}</div>
              {empCohort && (() => {
                const co = COHORTS.find(c => c.id === empCohort);
                const coBenefits = pkg.filter(b => co.topBids.includes(b.id));
                const otherBenefits = pkg.filter(b => !co.topBids.includes(b.id) && !b.isIncentive);
                const val = calcCohortValue(selected, empCohort);
                const descriptions = {
                  1: "Your health insurance and other benefit premiums are deducted before taxes, saving you money on every paycheck.",
                  2: "Your employer contributes to your retirement through a 401(k) plan. Even small amounts grow significantly over time.",
                  3: "Your employer offers a 403(b) retirement savings plan with employer contributions.",
                  4: "You have access to a Health Savings Account with an employer contribution. This is tax-free money for medical expenses that rolls over every year.",
                  5: "You can set aside pre-tax money for medical expenses like copays, prescriptions, and dental or vision care. Up to $640 rolls over each year.",
                  6: "You can save up to $7,500/year in pre-tax dollars for childcare costs, plus your employer adds a seed contribution to get you started.",
                  7: "Your employer offers health insurance for you and your family. This is the most valuable benefit in your package.",
                  8: "Your employer provides a monthly health care reimbursement you can use toward individual health insurance or medical expenses.",
                  9: "Your employer provides $50,000 in life insurance at no cost to you, protecting your family.",
                  10: "If you're unable to work due to illness or injury, disability insurance replaces a portion of your income.",
                  11: "Starting May 2026, you're eligible for up to 12 weeks of paid leave for family or medical reasons.",
                  12: "You earn 1 hour of paid leave for every 40 hours worked, up to 40 hours per year. Use it for any reason.",
                  13: "Your employer will pay up to $5,250/year toward your student loans or continuing education, tax-free. Plus, Maine offers a $2,500/year tax credit on your own student loan payments.",
                  14: "You can pay for transit passes and parking with pre-tax dollars, saving you money on your commute.",
                  15: "Free, confidential financial coaching is available to help with budgeting, debt, and planning.",
                  16: "If you face an unexpected expense, an interest-free emergency loan is available through payroll, with no credit check.",
                  19: "When your regular childcare falls through, back-up care is available so you don't have to miss work.",
                  21: "Your employer offers a SIMPLE IRA retirement savings plan. Your contributions grow tax-deferred.",
                  22: "Free, confidential counseling is available for stress, family issues, substance use, legal questions, and more.",
                  23: "If you're growing your family through adoption, your employer covers up to $17,280 in adoption expenses tax-free.",
                  27: "Maine requires employers to offer retirement savings. You're automatically enrolled and can adjust your contribution or opt out at any time.",
                  28: "You have access to an emergency savings account linked to your retirement plan. Save up to $2,500 that you can withdraw anytime, tax-free, no questions asked.",
                  29: "Your student loan payments count toward your employer's retirement match. You get retirement savings building even while you're paying off your loans.",
                };
                return (
                  <div className="bg-gray-50 rounded-xl p-6">
                    <div className="text-center mb-4">
                      <p className="text-3xl mb-1">{co.icon}</p>
                      <h4 className="text-lg font-bold" style={{ color: T }}>Your Benefits at a Glance</h4>
                      <p className="text-sm text-gray-500">For {co.name} ({co.age})</p>
                      <p className="text-2xl font-bold mt-2" style={{ color: G }}>{fmt(val)}<span className="text-sm font-normal text-gray-500"> /year in total value</span></p>
                    </div>
                    <div className="space-y-3 mt-4">
                      {[...coBenefits, ...otherBenefits].map(b => (
                        <div key={b.id} className="bg-white rounded-lg p-3 border border-gray-200">
                          <p className="text-sm font-semibold text-gray-900">{b.n}</p>
                          <p className="text-xs text-gray-600 mt-1">{descriptions[b.id] || b.desc}</p>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-gray-400 mt-4 text-center">This summary is for illustration. Actual benefits, eligibility, and amounts are governed by plan documents.</p>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* ═══ SCENARIO COMPARISON MODAL ═══ */}
      {showCompare && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" onClick={() => setShowCompare(false)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-auto" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b flex justify-between"><h3 className="text-lg font-bold" style={{ fontFamily: "Georgia,serif" }}>Compare Scenarios</h3><button onClick={() => setShowCompare(false)} className="text-gray-400 text-xl">&times;</button></div>
            <div className="p-6">
              <p className="text-xs text-gray-500 mb-4">Select a saved package to compare against your current package side-by-side.</p>
              {comparePkg ? (() => {
                const cBenefits = B.filter(b => (comparePkg.selectedIds || []).includes(b.id));
                const cOrg = comparePkg.org || org;
                const cHc = Number(cOrg.headcount) || hc;
                const cMi = Number(cOrg.medianIncome) || mi;
                const cT = (comparePkg.intensity ?? 1) === 0 ? 0 : (comparePkg.intensity ?? 1) === 1 ? 0.5 : 1;
                const cCost = cBenefits.reduce((s, b) => s + calcCost(b, cHc, cMi, cT), 0);
                const cFICA = cBenefits.reduce((s, b) => s + calcFICA(b, cHc), 0);
                const cNet = cCost - cFICA;
                const cEV = cBenefits.reduce((s, b) => s + b.ev, 0);
                const cPerEE = cHc ? Math.round(cNet / cHc / 12) : 0;
                const rows = [
                  ["Benefits selected", selected.size, (comparePkg.selectedIds||[]).length],
                  ["Gross cost/yr", fmt(totalCost), fmt(cCost)],
                  ["FICA savings/yr", fmt(totalFICA), fmt(cFICA)],
                  ["Net cost/yr", fmt(netCost), fmt(cNet)],
                  ["Per EE/mo", fmt(perEE), fmt(cPerEE)],
                  ["Employee value/yr", fmt(totalEV), fmt(cEV)],
                  ["Value as % of salary", Math.round(totalEV/mi*100)+"%", Math.round(cEV/cMi*100)+"%"],
                ];
                return (
                  <div>
                    <div className="grid grid-cols-3 gap-2 text-sm">
                      <div className="font-bold text-gray-500 text-xs uppercase">Metric</div>
                      <div className="font-bold text-xs uppercase" style={{ color: G }}>Current Package</div>
                      <div className="font-bold text-xs uppercase" style={{ color: A }}>{comparePkg.name}</div>
                      {rows.flatMap(([label, a, b], i) => [
                        <div key={`l${i}`} className="py-2 border-b border-gray-100 text-gray-600">{label}</div>,
                        <div key={`a${i}`} className="py-2 border-b border-gray-100 font-semibold">{a}</div>,
                        <div key={`b${i}`} className="py-2 border-b border-gray-100 font-semibold">{b}</div>,
                      ])}
                    </div>
                    <button onClick={() => setComparePkg(null)} className="mt-4 text-xs text-gray-500 underline">Choose a different package</button>
                  </div>
                );
              })() : (
                <div className="space-y-2">{saves.length === 0 ? (
                  <div className="text-center py-4">
                    <p className="text-sm text-gray-400 mb-3">Save your current package first, then adjust and save a second scenario to compare.</p>
                    <button onClick={() => { setShowCompare(false); setShowSave(true); }} className="px-4 py-2 rounded-lg text-sm text-white" style={{ background: T }}>Save Current Package</button>
                  </div>
                ) : saves.map(s => (
                  <button key={s.key} onClick={() => setComparePkg(s)} className="w-full flex items-center justify-between p-3 rounded-lg border hover:bg-gray-50 text-left">
                    <div><div className="text-sm font-semibold">{s.name}</div><div className="text-xs text-gray-500">{s.org?.headcount} EE | {(s.selectedIds||[]).length} benefits</div></div>
                    <span className="text-xs font-medium" style={{ color: G }}>Compare</span>
                  </button>
                ))}</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ═══ LEAD CAPTURE / CONTACT MODAL ═══ */}
      {showContact && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" onClick={() => setShowContact(false)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b">
              <h3 className="text-lg font-bold" style={{ fontFamily: "Georgia,serif" }}>Talk to an Advisor</h3>
              <p className="text-xs text-gray-500 mt-1">Your package ({selected.size} benefits, {fmt(netCost)}/yr net cost) will be shared so Nate can pick up right where you left off.</p>
            </div>
            <div className="p-6 space-y-4">
              {contactSent ? (
                <div className="text-center py-4"><div className="text-3xl mb-2">&#10003;</div><p className="font-bold text-gray-900">Thank you!</p><p className="text-sm text-gray-500 mt-1">Nate Moody will follow up with you shortly. Your package ({selected.size} benefits, {fmt(netCost)}/yr) has been saved for the conversation.</p></div>
              ) : (<>
                <div><label className="block text-xs font-semibold text-gray-600 mb-1">Your Name *</label><input value={contactForm.name} onChange={e => setContactForm(p => ({ ...p, name: e.target.value }))} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-600" /></div>
                <div><label className="block text-xs font-semibold text-gray-600 mb-1">Email *</label><input type="email" value={contactForm.email} onChange={e => setContactForm(p => ({ ...p, email: e.target.value }))} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-600" /></div>
                <div><label className="block text-xs font-semibold text-gray-600 mb-1">Phone (optional)</label><input value={contactForm.phone} onChange={e => setContactForm(p => ({ ...p, phone: e.target.value }))} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-600" /></div>
                <div><label className="block text-xs font-semibold text-gray-600 mb-1">Company</label><input value={contactForm.company} onChange={e => setContactForm(p => ({ ...p, company: e.target.value }))} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-600" /></div>
                <div><label className="block text-xs font-semibold text-gray-600 mb-1">What would you like help with?</label><textarea value={contactForm.notes} onChange={e => setContactForm(p => ({ ...p, notes: e.target.value }))} rows={2} placeholder="e.g. setting up a 401(k), PFML compliance, benefits strategy..." className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-600" /></div>
                <button onClick={() => {
                  if (!contactForm.name || !contactForm.email) return;
                  const benefitNames = pkg.map(b => b.n).join(", ");
                  const subject = encodeURIComponent("ALICE Benefits Advisor: " + (contactForm.company || contactForm.name));
                  const body = encodeURIComponent(
                    "New inquiry from the ALICE Benefits Advisor tool:\n\n" +
                    "Name: " + contactForm.name + "\n" +
                    "Email: " + contactForm.email + "\n" +
                    "Phone: " + (contactForm.phone || "Not provided") + "\n" +
                    "Company: " + (contactForm.company || "Not provided") + "\n" +
                    "Notes: " + (contactForm.notes || "None") + "\n\n" +
                    "--- Package Summary ---\n" +
                    "Industry: " + (org.sector || "Not selected") + "\n" +
                    "Entity Type: " + (org.entityType || "Not selected") + "\n" +
                    "Headcount: " + (org.headcount || "N/A") + "\n" +
                    "Median Income: " + fmt(mi) + "\n" +
                    "County: " + (org.county || "Not selected") + "\n" +
                    "Benefits Selected (" + selected.size + "): " + benefitNames + "\n" +
                    "Net Annual Cost: " + fmt(netCost) + "\n" +
                    "FICA Savings: " + fmt(totalFICA) + "\n" +
                    "Employee Value: " + fmt(totalEV) + "/EE/yr\n" +
                    "Retention ROI: " + fmt(turnSave) + "/yr\n\n" +
                    "Challenges: " + (challenges.length > 0 ? challenges.join(", ") : "None selected") + "\n\n" +
                    "Sent from ALICE Benefits Advisor | lebelharriman.com"
                  );
                  window.open("mailto:nmoody@lebelharriman.com?subject=" + subject + "&body=" + body, "_self");
                  setContactSent(true);
                }} disabled={!contactForm.name || !contactForm.email} className="w-full py-3 rounded-lg font-semibold text-white disabled:opacity-30" style={{ background: T }}>Send My Package to an Advisor</button>
                <p className="text-xs text-gray-400 text-center">Opens your email client with your package summary pre-filled. You can also reach Nate directly at nmoody@lebelharriman.com.</p>
              </>)}
            </div>
          </div>
        </div>
      )}

      {/* Save modal */}
      {showSave && (
        <div className="fixed inset-0 bg-black bg-opacity-40 z-50 flex items-center justify-center p-4" onClick={() => setShowSave(false)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[80vh] overflow-auto" onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b"><div className="flex justify-between"><h3 className="text-lg font-bold" style={{ fontFamily: "Georgia,serif" }}>Save / Load Packages</h3><button onClick={() => setShowSave(false)} className="text-gray-400 text-xl">&times;</button></div>
              {step === 2 && selected.size > 0 && <div className="flex gap-2 mt-4"><input value={saveName} onChange={e => setSaveName(e.target.value)} placeholder="Package name" className="flex-1 border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-600" /><button onClick={handleSave} className="px-4 py-2 rounded-lg text-sm text-white" style={{ background: G }}>Save</button></div>}
              {msg && <p className="text-xs text-teal-700 mt-2">{msg}</p>}
            </div>
            <div className="p-5">{saves.length === 0 ? <p className="text-sm text-gray-400">No saved packages yet.</p> :
              <div className="space-y-2">{saves.map(s => (
                <div key={s.key} className="flex items-center justify-between p-3 rounded-lg border hover:bg-gray-50">
                  <div><div className="text-sm font-semibold">{s.name}</div><div className="text-xs text-gray-500">{s.org?.headcount} EE | {s.selectedIds?.length} benefits</div></div>
                  <div className="flex gap-2"><button onClick={() => handleLoad(s)} className="px-3 py-1.5 text-xs rounded-lg text-white" style={{ background: T }}>Load</button><button onClick={async () => { await deleteData(s.key); refreshSaves(); }} className="px-3 py-1.5 text-xs rounded-lg text-red-600 border border-red-200">Del</button></div>
                </div>
              ))}</div>}</div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   COHORT GUIDE (with Build This Package button)
   ═══════════════════════════════════════════════════════════════ */
function CohortsTab({ onBuildCohort }) {
  const [sel, setSel] = useState(new Set());
  const toggle = id => setSel(p => { const s = new Set(p); s.has(id) ? s.delete(id) : s.add(id); return s; });
  const selectedCohorts = COHORTS.filter(c => sel.has(c.id));

  // Combined benefits from all selected cohorts (deduplicated)
  const combinedBids = [...new Set(selectedCohorts.flatMap(c => c.topBids))];
  const combinedBenefits = combinedBids.map(id => B.find(b => b.id === id)).filter(Boolean);

  // Build combined package for all selected cohorts
  const handleBuildCombined = () => {
    const combined = { topBids: combinedBids, name: selectedCohorts.map(c => c.name).join(" + ") };
    onBuildCohort(combined);
  };

  return (
    <div className="max-w-5xl mx-auto py-8 sm:py-12 px-4 sm:px-6">
      <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2" style={{ fontFamily: "Georgia,serif" }}>Benefits by Employee Cohort</h1>
      <p className="text-gray-500 mb-2">Different employees need different benefits. Select the cohorts that make up your workforce.</p>
      <p className="text-xs text-teal-700 mb-6">Select multiple cohorts to see a combined recommendation that covers your entire team.</p>

      {/* Cohort grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-8">{COHORTS.map(co => {
        const on = sel.has(co.id);
        return (
          <button key={co.id} onClick={() => toggle(co.id)} className={cx("p-4 rounded-xl border-2 text-left transition-all", on ? "border-teal-700 bg-teal-50" : "border-gray-200 bg-white hover:border-gray-300")}>
            <div className="flex items-center gap-3">
              <div className={cx("w-6 h-6 rounded border-2 flex items-center justify-center flex-shrink-0 text-xs font-bold", on ? "border-teal-700 bg-teal-700 text-white" : "border-gray-300")}>{on && "\u2713"}</div>
              <span className="text-2xl">{co.icon}</span>
              <div><div className="text-sm font-bold text-gray-900">{co.name}</div><div className="text-xs text-gray-500">{co.age} | {co.desc}</div></div>
            </div>
          </button>
        );
      })}</div>

      {/* Combined build action */}
      {selectedCohorts.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          {/* Header */}
          <div className="p-4 sm:p-6" style={{ background: T }}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-white">{selectedCohorts.length === 1 ? selectedCohorts[0].name : `${selectedCohorts.length} Cohorts Selected`}</h2>
                <p className="text-sm text-gray-400">{selectedCohorts.map(c => c.icon + " " + c.name).join("  |  ")}</p>
              </div>
              <button onClick={handleBuildCombined} className="px-5 py-2.5 rounded-lg text-sm font-semibold flex-shrink-0" style={{ background: A, color: "white" }}>
                {selectedCohorts.length === 1 ? "Build This Package" : "Build Combined Package"}
              </button>
            </div>
          </div>

          <div className="p-6">
            {/* Strategy cards for each selected cohort */}
            <div className={cx("gap-4 mb-6", selectedCohorts.length > 1 ? "grid grid-cols-1 sm:grid-cols-2" : "")}>
              {selectedCohorts.map(c => (
                <div key={c.id} className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                  <p className="text-sm font-semibold text-amber-900 mb-1">{c.icon} {c.name} Strategy</p>
                  <p className="text-sm text-amber-800">{c.strategy}</p>
                </div>
              ))}
            </div>

            {/* Radar chart - works for single or multiple cohorts */}
            {(() => {
              const RADAR_COLORS = ["#1A6B5A","#C6923A","#2563EB","#DC2626","#7C3AED","#059669","#D97706","#4F46E5","#0891B2","#BE185D"];
              const dims = [
                {k:"Financial Security", bids:[2,3,21,15,16,28,29]},
                {k:"Health", bids:[7,8,4,5,22]},
                {k:"Income Protection", bids:[9,10,11]},
                {k:"Family & Caregiving", bids:[6,19,12,23]},
                {k:"Education & Mobility", bids:[13,14,29]},
                {k:"Immediate Relief", bids:[28,16,15]},
              ];
              const radarData = dims.map(d => {
                const row = { dim: d.k };
                selectedCohorts.forEach((c, i) => {
                  row[c.id] = Math.min(100, Math.round(d.bids.filter(id => c.topBids.includes(id)).length / d.bids.length * 100));
                });
                return row;
              });
              return (
                <div className="bg-gray-50 rounded-xl p-4 mb-6">
                  <p className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2 text-center">
                    {selectedCohorts.length === 1 ? "Coverage Profile" : "Coverage Comparison"}
                  </p>
                  <ResponsiveContainer width="100%" height={260}>
                    <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="65%">
                      <PolarGrid stroke="#E5E7EB" />
                      <PolarAngleAxis dataKey="dim" tick={{fontSize:10,fill:"#6B7280"}} />
                      <PolarRadiusAxis angle={30} domain={[0,100]} tick={{fontSize:8}} />
                      {selectedCohorts.map((c, i) => (
                        <Radar key={c.id} name={c.name} dataKey={c.id} stroke={RADAR_COLORS[i % RADAR_COLORS.length]} fill={RADAR_COLORS[i % RADAR_COLORS.length]} fillOpacity={selectedCohorts.length === 1 ? 0.3 : 0.12} strokeWidth={2} />
                      ))}
                    </RadarChart>
                  </ResponsiveContainer>
                  {/* Legend */}
                  <div className="flex flex-wrap justify-center gap-3 mt-2">
                    {selectedCohorts.map((c, i) => (
                      <div key={c.id} className="flex items-center gap-1.5 text-xs">
                        <div className="w-3 h-3 rounded-full" style={{ background: RADAR_COLORS[i % RADAR_COLORS.length] }} />
                        <span className="text-gray-600">{c.icon} {c.name}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-gray-400 text-center mt-2">{selectedCohorts.length === 1 ? "Gaps in coverage suggest additional benefits to consider." : "Overlapping coverage shows where cohorts share needs. Gaps in one cohort may be strengths in another."}</p>
                </div>
              );
            })()}

            {/* Combined priority benefits */}
            <h3 className="text-sm font-bold text-gray-700 mb-3 uppercase tracking-wider">
              {selectedCohorts.length === 1 ? "Priority Benefits" : `Combined Benefits (${combinedBenefits.length} unique)`}
            </h3>
            {selectedCohorts.length > 1 && (
              <p className="text-xs text-gray-500 mb-3">Benefits recommended across your selected cohorts. Badges show which cohort(s) each benefit serves.</p>
            )}
            <div className="space-y-2">{combinedBenefits.map((b, i) => {
              const servingCohorts = selectedCohorts.filter(c => c.topBids.includes(b.id));
              return (
                <div key={b.id} className="flex items-center gap-3 p-3 rounded-lg bg-gray-50">
                  <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-teal-800 bg-teal-100">{i + 1}</span>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-gray-900">{b.n}</span>
                      {b.maine && <span className="text-xs px-1.5 py-0.5 rounded font-bold" style={{ background: "#276749", color: "white" }}>{typeof b.maine === "string" ? b.maine : "ME"}</span>}
                    </div>
                    {selectedCohorts.length > 1 && (
                      <div className="flex gap-1 mt-1">{servingCohorts.map(c => (
                        <span key={c.id} className="text-xs bg-teal-100 text-teal-700 px-1.5 py-0.5 rounded">{c.icon} {c.name}</span>
                      ))}</div>
                    )}
                  </div>
                  <span className="text-xs text-gray-500">{b.cx}</span>
                </div>
              );
            })}</div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   LIBRARY (uses DETAIL from previous version if available, else basic)
   ═══════════════════════════════════════════════════════════════ */
/* ═══════════════════════════════════════════════════════════════
   LIBRARY DATA (detailed reference for each benefit)
   ═══════════════════════════════════════════════════════════════ */
const LIB = {
  1: { how: "A Section 125 Cafeteria Plan is a written plan document that allows employees to choose between cash (taxable wages) and qualified benefits (pre-tax). Without this legal wrapper, all payroll deductions for health premiums, FSA contributions, and HSA contributions are post-tax, meaning both employer and employee pay unnecessary FICA (7.65% each) and income taxes on those amounts. The plan must satisfy nondiscrimination testing (eligibility, benefits, and key employee concentration tests) annually. Elections are irrevocable for the plan year unless the employee experiences a qualifying life event under Treasury Reg. 1.125-4 (marriage, birth, divorce, loss of other coverage, etc.).",
    vendors: ["Employee Benefits Corporation (ebc-inc.com)", "DataPath (dpath.com)", "Benefit Focus (benefitfocus.com)"],
    resources: ["IRS Publication 15-B (Employer's Tax Guide to Fringe Benefits)", "Treasury Reg. 1.125-1 through 1.125-7", "irs.gov/pub/irs-pdf/p15b.pdf"] },
  2: { how: "A 401(k) plan allows employees to defer pre-tax or Roth after-tax wages into individual retirement accounts, with optional employer matching or nonelective contributions. The 2025 employee deferral limit is $23,500 ($31,000 with age 50+ catch-up; a new 'super catch-up' of $11,250 for ages 60-63 under SECURE 2.0). Safe Harbor plans eliminate ADP/ACP nondiscrimination testing by committing to either a 3% nonelective contribution to all eligible employees or a matching formula (100% on first 3%, 50% on next 2%). SECURE 2.0 requires auto-enrollment (3-10% default, 1%/yr escalation) for plans established after 12/29/2022. Employer contributions are deductible up to 25% of total eligible payroll. Plans with 100+ participants require an independent audit with the Form 5500.",
    vendors: ["Vestwell (vestwell.com)", "American Funds / Capital Group (americanfunds.com)", "Principal Financial (principal.com)", "Fidelity Investments (fidelity.com)"],
    resources: ["irs.gov/retirement-plans/401k-plans", "irs.gov/retirement-plans/401k-plan-fix-it-guide", "dol.gov/agencies/ebsa/about-ebsa/our-activities/resource-center/publications/choosing-a-retirement-solution"] },
  3: { how: "A 403(b) plan is the tax-exempt organization equivalent of a 401(k), available to public schools, churches, and 501(c)(3) nonprofits. The 2025 employee deferral limit is the same as 401(k) ($23,500 base). A unique feature is the 15-year catch-up: employees with 15+ years of service at the same organization can defer an additional $3,000/year (up to $15,000 lifetime) above the standard limit. ERISA coverage depends on plan structure: church plans and certain governmental plans may be exempt. Employer contributions are available and function similarly to 401(k) matching. Universal availability is required unless specific exclusions apply.",
    vendors: ["Vestwell (vestwell.com)", "American Funds / Capital Group (americanfunds.com)", "Principal Financial (principal.com)", "Fidelity Investments (fidelity.com)"],
    resources: ["irs.gov/retirement-plans/403b-plans", "irs.gov/retirement-plans/retirement-plans-faqs-regarding-403b-tax-sheltered-annuity-plans"] },
  4: { how: "A Health Savings Account is a triple-tax-advantaged account available only to individuals enrolled in an HDHP (2025 minimum deductible: $1,650 individual / $3,300 family). Contributions are pre-tax (via payroll) or tax-deductible (direct), growth is tax-free, and qualified medical withdrawals are tax-free. 2025 contribution limits: $4,300 individual / $8,550 family. Employer seed contributions count against these limits. Funds roll over indefinitely and are portable. After age 65, non-medical withdrawals are taxed as income (like a traditional IRA) but no penalty. For ALICE workers, the employer seed ($500-$1,000) offsets the high-deductible barrier that otherwise prevents participation. The HSA custodian holds the funds; the employer facilitates payroll deductions.",
    vendors: ["HealthEquity (healthequity.com)", "Fidelity HSA (fidelity.com/go/hsa)", "HSA Bank (hsabank.com)"],
    resources: ["irs.gov/publications/p969", "irs.gov/pub/irs-pdf/p969.pdf", "healthequity.com/learn/hsa"] },
  5: { how: "A Healthcare FSA allows employees to set aside pre-tax dollars for qualified medical expenses not covered by insurance (copays, deductibles, prescriptions, dental, vision). The 2025 limit is $3,300 per employee. The plan must offer uniform coverage: the full annual election amount must be available on day one of the plan year regardless of contributions made. Employers choose between a $640 carryover provision or a 2.5-month grace period (not both). A Limited-Purpose FSA (dental and vision only) must be used if employees also have HSAs. FSA funds are use-it-or-lose-it beyond the carryover/grace period. Employer contributions are optional and deductible.",
    vendors: ["Employee Benefits Corporation (ebc-inc.com)", "HealthEquity (healthequity.com)", "WEX (wexinc.com)"],
    resources: ["irs.gov/pub/irs-pdf/p969.pdf", "irs.gov/newsroom/health-flexible-spending-arrangements"] },
  6: { how: "A Dependent Care FSA allows pre-tax payroll deductions for qualifying childcare and dependent care expenses (daycare, after-school programs, summer camps, elder care). The 2026 limit is $7,500 for married filing jointly ($3,750 MFS), increased from $5,000 by P.L. 119-21. Unlike healthcare FSAs, DCFSA does NOT require uniform coverage; only amounts actually contributed are available. An employer seed contribution ($500-$1,000) makes participation accessible for ALICE workers who otherwise can't afford to lock up money pre-tax. The DCFSA interacts with the Child and Dependent Care Tax Credit; employees must choose the more beneficial option.",
    vendors: ["Employee Benefits Corporation (ebc-inc.com)", "DataPath (dpath.com)", "WEX (wexinc.com)"],
    resources: ["irs.gov/publications/p503", "irs.gov/taxtopics/tc602"] },
  7: { how: "Employer-sponsored group health insurance provides medical coverage to employees and eligible dependents. Employers with 50+ FTEs face an ACA Employer Shared Responsibility penalty if they don't offer minimum essential coverage to 95%+ of FT employees that meets minimum value (covers 60%+ of costs) and is affordable (employee's share for self-only coverage doesn't exceed 9.02% of household income in 2025). Employer premium contributions are deductible as a business expense and excluded from employee income. In Maine, Community Health Options is the only remaining ACA CO-OP insurer. The SHOP marketplace is available for employers with 1-50 employees. Income-tiered premium structures help ALICE workers access coverage.",
    vendors: ["Community Health Options (communityhealthoptions.com)", "Anthem Blue Cross Blue Shield of Maine (anthem.com)", "Aetna / CVS Health (aetna.com)"],
    resources: ["healthcare.gov/small-businesses/employers", "irs.gov/affordable-care-act/employers", "maine.gov/pfr/insurance"] },
  8: { how: "A Qualified Small Employer HRA is available to employers with fewer than 50 FTEs that do NOT offer group health insurance. The employer sets a defined monthly reimbursement amount (2025 max: $6,150 individual / $12,450 family) and reimburses employees for individual health insurance premiums and qualified medical expenses. Employees must have minimum essential coverage. QSEHRA amounts are excludable from income up to the annual limits. Employers must provide a written notice to eligible employees at least 90 days before the plan year (or on hire date). Unlike ICHRA, QSEHRA has a single class of employees with one reimbursement level.",
    vendors: ["PeopleKeep (peoplekeep.com)", "Take Command (takecommandhealth.com)", "Remodel Health (remodelhealth.com)"],
    resources: ["irs.gov/newsroom/qualifying-small-employer-health-reimbursement-arrangements-qsehras", "healthcare.gov/small-businesses/learn-more/qsehra"] },
  9: { how: "Under IRC Section 79, employer-paid group term life insurance up to $50,000 is excluded from the employee's income. Coverage above $50,000 triggers imputed income based on IRS Table I rates (age-banded monthly costs per $1,000 of excess coverage). The imputed income is reported on the W-2 in Boxes 1, 3, and 5. At $3-$8/month per employee, this is the highest-ROI benefit available: it provides meaningful financial protection for families and signals employer investment in employee wellbeing. Many employers cap coverage at $50,000 to avoid imputed income complications. Coverage can be set as a flat amount or a multiple of salary (1x or 2x).",
    vendors: ["Unum (unum.com) - HQ in Portland, ME", "The Hartford (thehartford.com)", "MetLife (metlife.com)"],
    resources: ["irs.gov/pub/irs-pdf/p15b.pdf (Section 2 - Group Term Life)", "irs.gov/government-entities/federal-state-local-governments/group-term-life-insurance"] },
  10: { how: "Split-funded disability replaces income when an employee cannot work due to illness or injury. The recommended structure: employer pays STD premiums (benefits are then taxable to employee, but employer gets the deduction), employee pays LTD premiums post-tax (benefits are received tax-free when needed most). STD typically covers 60-70% of income for 13-26 weeks; LTD picks up after the elimination period and can continue to age 65. With Maine PFML launching May 2026, coordination is critical: PFML provides 12 weeks at 90% of wages up to 50% of AWW + 66% above that, capped at 100% AWW. Employers should review elimination periods, benefit offsets, and whether STD/LTD policies include PFML integration riders.",
    vendors: ["Unum (unum.com) - HQ in Portland, ME", "The Hartford (thehartford.com)", "Lincoln Financial (lfg.com)"],
    resources: ["irs.gov/pub/irs-pdf/p15b.pdf", "dol.gov/agencies/whd/fmla", "maine.gov/paidleave"] },
  11: { how: "Maine's Paid Family and Medical Leave program provides up to 12 weeks of paid leave per benefit year for qualifying reasons: bonding with a new child, caring for a family member with a serious health condition, the employee's own serious health condition, qualifying military exigency, or safe leave (domestic violence). Benefits are calculated at 90% of wages up to 50% of the statewide average weekly wage, plus 66% of wages above that, capped at 100% of AWW. Premium is 1% of wages split equally (0.5% employer, 0.5% employee); employers with fewer than 15 employees are exempt from the employer share. Benefits begin May 1, 2026. Employers may opt for a private plan ($500 application fee) that must provide benefits at least as generous as the state plan.",
    vendors: ["State Plan Administrator: Aflac (aflac.com)", "Private Plan Carriers: Unum, The Hartford, MetLife, Lincoln Financial", "maine.gov/paidleave"],
    resources: ["maine.gov/paidleave", "pfml.maine.gov/contributions", "IRS Revenue Ruling 2025-4"] },
  12: { how: "Maine's Earned Paid Leave law (effective 2021) requires employers with 10+ employees to provide paid leave that accrues at 1 hour per 40 hours worked, up to 40 hours per year. Employees may use leave for any reason after 120 days of employment. Employers cannot require employees to state a reason for using leave or require the employee to find shift coverage. Up to 40 hours may carry over to the following year, but employers may cap total accrual at 40 hours. Employers who offer a PTO policy that meets or exceeds these requirements (accrual rate + annual hours) are in compliance.",
    vendors: ["Tracked through payroll systems: ADP, Paychex, Gusto", "Paper Trails (papertrails.com) - Maine-based payroll"],
    resources: ["maine.gov/labor/labor_laws/earnedpaidleave", "maine.gov/labor/labor_laws/posters.html"] },
  13: { how: "Under IRC Section 127, employers can provide up to $5,250/year in tax-free educational assistance per employee. This covers tuition, fees, books, and (permanently extended by P.L. 119-21) employer student loan repayment. The $5,250 cap is shared between tuition and loan payments. A written plan document is required (separate from the SPD), and the plan cannot discriminate in favor of HCEs: no more than 5% of total benefits may go to shareholders/5%+ owners. Education does not need to be job-related (unlike IRC 132 working condition fringe). In Maine, this pairs with the Student Loan Repayment Tax Credit (SLRTC): employees can claim up to $2,500/yr ($25,000 lifetime) on their own personal loan payments in addition to the employer benefit.",
    vendors: ["Candidly (candidly.com)", "Tuition.io (tuition.io)", "Fidelity Student Debt Program (fidelity.com)"],
    resources: ["irs.gov/newsroom/tax-benefits-for-education", "irs.gov/pub/irs-pdf/p15b.pdf", "maine.gov/revenue/taxes/tax-relief-credits-programs/income-tax-credits/student-loan-repayment-tax-credit"] },
  14: { how: "Under IRC 132(f), employees can exclude up to $325/month (2025) each for qualified transit passes and qualified parking from taxable income via pre-tax payroll deductions. The employer bears zero direct cost beyond administration; the entire benefit is funded by the employee's pre-tax election. Both employer and employee save FICA (7.65%) on every dollar deducted. This is particularly impactful for ALICE workers in Portland, Lewiston, Bangor, and other areas served by public transit, vanpools, or paid parking. Employers can also choose to provide transit benefits as an employer-paid fringe, which is deductible. Bicycle commuting benefits are no longer excluded (suspended through 2025 by TCJA).",
    vendors: ["WageWorks / HealthEquity (healthequity.com)", "Edenred Commuter Benefits (edenredcommute.com)", "TransitChek (transitchek.com)"],
    resources: ["irs.gov/pub/irs-pdf/p15b.pdf (Section 2 - Transportation)", "irs.gov/newsroom/transportation-tax-benefits"] },
  15: { how: "Employer-sponsored financial coaching provides employees with one-on-one access to certified financial professionals for budgeting, debt management, credit repair, benefits navigation, and savings strategies. Unlike financial wellness apps, coaching addresses the specific barriers ALICE workers face: payday lending cycles, benefit eligibility confusion, inability to build a $400 emergency reserve, and food/housing insecurity. The employer cost ($50-$200/EE/year) is deductible as an ordinary business expense under IRC 162. IDEXX in Westbrook, ME, reported $3,800 average debt reduction per participant in their financial coaching program. Programs can be delivered in-person, by phone, or virtually.",
    vendors: ["Enrich (enrich.org)", "Financial Finesse (financialfinesse.com)", "TIFIN @Work (tifinwealth.com)"],
    resources: ["cfpb.gov/consumer-tools/financial-well-being", "shrm.org (search: financial wellness programs)", "financialhealthnetwork.org"] },
  16: { how: "Income advance programs provide employees with interest-free emergency loans ($250-$2,500) repaid via automatic payroll deductions over 3-12 months. No credit check. No interest. This prevents the $500 emergency that drives ALICE workers to payday lenders (300-500% APR), 401(k) hardship withdrawals, or job abandonment. The Rhino Foods Foundation in Vermont pioneered this model and provides implementation consulting. The employer bears minimal cost (loan loss reserve of 1-3%) because payroll deduction repayment rates exceed 95%. Funds can come from the employer directly, a credit union partnership, or a third-party fintech. This is not a tax-advantaged benefit per se, but the retention ROI is among the highest of any program.",
    vendors: ["Rhino Foods Foundation / Income Advance model (rhinofoodsfoundation.org)", "Payactiv (payactiv.com) - earned wage access", "Branch (branchapp.com)"],
    resources: ["rhinofoodsfoundation.org/income-advance", "cfpb.gov/about-us/newsroom/cfpb-issues-report-on-employer-sponsored-small-dollar-loans", "assetfunders.org (search: employer-sponsored small dollar loans)"] },
  19: { how: "Employer-sponsored back-up and sick-child care provides temporary childcare when an employee's regular arrangement falls through (provider illness, school closure, child illness that precludes daycare). Typically structured as a contracted network of in-home and center-based providers available on short notice. The employer subsidizes 80-100% of the cost for a defined number of uses per year (e.g., 10 days). Cost: $200-$500/EE/year. Deductible under IRC 162 as ordinary business expense. One avoided absence saves $200-$400 in lost productivity. For ALICE workers with fragile childcare arrangements, this benefit directly prevents the absent day that leads to the written warning that leads to the termination.",
    vendors: ["Bright Horizons Back-Up Care (brighthorizons.com/backup-care)", "Care.com for Business (care.com/business)", "Kindercare Backup Care (kindercare.com)"],
    resources: ["shrm.org (search: backup childcare benefit)", "bipartisanpolicy.org/topics/child-care"] },
  20: { how: "Maine's Employment Tax Increment Financing program provides a refund of 30-80% of the state income tax withholdings attributable to net new qualifying jobs for up to 10 years. To qualify: 5+ net new FTE positions within 2 calendar years, wages above county average, group health insurance access, and access to an ERISA-qualified retirement plan. The 'But For' letter must be submitted to DECD before any public announcement of the project. ETIF is certified by DECD and administered by Maine Revenue Services. Retail-only and certain nonprofit employers are not eligible. For businesses also certified under Pine Tree Development Zones, the ETIF rate is 80%. Annual reporting to DECD is required by March 15.",
    vendors: ["Maine DECD (maine.gov/decd)", "Lebel & Harriman for retirement plan requirement", "Local CPA for tax credit documentation"],
    resources: ["maine.gov/decd/business-development/financial-incentives-resources/employment-tax-increment-financing", "maine.gov/revenue/taxes/tax-relief-credits-programs/income-tax-credits"] },
  21: { how: "A SIMPLE IRA (Savings Incentive Match Plan for Employees) is available to employers with 100 or fewer employees who don't maintain another qualified retirement plan. The 2025 employee deferral limit is $16,500 ($20,000 with age 50+ catch-up). Employers must either match contributions dollar-for-dollar up to 3% of compensation (can be reduced to 1% in 2 of 5 years) or contribute a flat 2% nonelective for all eligible employees. No Form 5500 filing. No nondiscrimination testing. No vesting schedule (all contributions are immediately 100% vested). Lower administrative cost than 401(k). The trade-off: lower deferral limits, no Roth option (until SECURE 2.0 provisions are fully implemented), no loan provision, and a 25% early withdrawal penalty in the first 2 years. Good stepping stone to 401(k) as the employer grows.",
    vendors: ["Vestwell (vestwell.com)", "American Funds / Capital Group (americanfunds.com)", "Fidelity Investments (fidelity.com)"],
    resources: ["irs.gov/retirement-plans/plan-sponsor/simple-ira-plan", "irs.gov/retirement-plans/choosing-a-retirement-plan-simple-ira-plan"] },
  22: { how: "An Employee Assistance Program provides confidential, short-term counseling and referral services for personal and work-related issues: mental health, substance use, family conflict, financial stress, legal referrals, grief, workplace conflict, and elder/childcare resources. Standard plans offer 3-8 sessions per issue per year at no cost to the employee. EAPs are available 24/7 by phone with scheduled in-person or virtual sessions. Employer premiums are excludable from employee income under IRC 105/106 as part of an employer-provided health plan. The ROI is well-documented: $3-$10 returned for every $1 spent through reduced absenteeism, presenteeism, disability claims, and turnover. For ALICE workers experiencing financial stress, EAP is often the first touchpoint for connecting to broader community resources. Programs with multilingual capability serve New Mainer populations.",
    vendors: ["KGA (kgreer.com) - New England-based", "ComPsych (compsych.com) - largest global EAP", "Lyra Health (lyrahealth.com) - tech-enabled"],
    resources: ["opm.gov/policy-data-oversight/worklife/employee-assistance-programs", "eapassn.org (Employee Assistance Professionals Association)", "shrm.org (search: EAP ROI)"] },
  23: { how: "Under IRC Section 137, employer-paid adoption expenses up to $17,280 (2025) per child are excludable from the employee's income. Qualifying expenses include adoption fees, court costs, attorney fees, traveling expenses, and other expenses directly related to the legal adoption of an eligible child. The exclusion applies to both domestic and international adoptions, and to the adoption of a child with special needs. Employer programs typically structure this as a reimbursement with proof of expenses. The number of actual claims per year is small for most employers (1-3%), making the real cost minimal while the cultural signal of family support is significant. A written plan document is not required but is recommended.",
    vendors: ["Administered internally through HR/payroll", "Dave Thomas Foundation for Adoption (davethomasfoundation.org) - adoption-friendly workplace guidance"],
    resources: ["irs.gov/taxtopics/tc607", "irs.gov/pub/irs-pdf/p15b.pdf", "davethomasfoundation.org/adoption-friendly-workplace"] },
  27: { how: "Maine's Retirement Savings mandate (P.L. 2021, c. 277) requires all private-sector employers with 5+ covered employees who have been in business for 2+ years to offer a qualified retirement savings option. Employers satisfy the mandate by offering their own retirement plan (401(k), 403(b), SIMPLE IRA, SEP, etc.) or enrolling employees in MERIT, the state-facilitated Roth IRA program. MERIT auto-enrolls employees at 5% of wages with 1% annual escalation to 10% maximum. Employees can adjust or opt out at any time. MERIT contributions go to a Roth IRA ($7,000 annual limit in 2025). Employer has no cost for MERIT but cannot provide matching contributions. Government entities, tribal governments, and businesses operating less than 2 years are exempt. Nate Moody of Lebel & Harriman serves on the Maine Retirement Savings Board that oversees MERIT.",
    vendors: ["MERIT (meritsaves.org) - state program via Vestwell", "Lebel & Harriman (lebelharriman.com) - for 401(k)/SIMPLE IRA alternatives", "Guideline (guideline.com) - low-cost 401(k)"],
    resources: ["meritsaves.org", "lebelharriman.com/retirement-regulatory-update-what-maine-employers-need-to-know-in-2025", "lebelharriman.com/maines-retirement-plan-mandate-final-rules-program-details"] },
  24: { how: "Maine provides a nonrefundable income tax credit to employers who provide qualified short-term or long-term disability income protection plans to their employees. The credit is claimed on Maine Schedule A (Other Tax Credits Worksheet). This incentivizes employers to offer disability coverage, which is particularly important for ALICE workers in physically demanding industries (manufacturing, healthcare, construction) where an injury or illness could mean total income loss. The credit stacks on top of the federal deduction for employer-paid disability premiums. To qualify, the plan must meet the definition of a qualified disability income protection plan under Maine statute. Both insured and self-insured plans may qualify.",
    vendors: ["Unum (unum.com) - HQ in Portland, ME", "The Hartford (thehartford.com)", "Lincoln Financial (lfg.com)"],
    resources: ["maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/25_sch_a_other_tax_cr_wksht_fillable.pdf", "36 M.R.S. - Credit for Disability Income Protection Plans"] },
  26: { how: "Maine provides a nonrefundable income tax credit for employers with 20 or fewer employees who incur expenses developing, instituting, and maintaining a workplace wellness program. Qualifying expenses include program design, health risk assessments, biometric screenings, EAP implementation, financial coaching vendor costs, wellness challenges, and health education materials. The credit is designed to level the playing field for small employers who lack the scale to negotiate low per-employee wellness program costs. This credit is particularly valuable when combined with an EAP ($1-$5/EE/month) or a financial coaching program, as both qualify. The credit is claimed on Maine Schedule A (Other Tax Credits Worksheet).",
    vendors: ["Enrich (enrich.org) - financial wellness", "KGA (kgreer.com) - New England EAP", "ComPsych (compsych.com) - EAP"],
    resources: ["maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/25_sch_a_other_tax_cr_wksht_fillable.pdf", "36 M.R.S. - Wellness Programs Credit"] },
  28: { how: "SECURE 2.0 Section 127 (effective 2024) allows employers with 401(k) or 403(b) plans to offer a pension-linked emergency savings account (PLESA). Non-highly-compensated employees are auto-enrolled at up to 3% of pay into a Roth after-tax account, capped at $2,500. The account is invested in a principal-preservation vehicle (money market or stable value). Withdrawals are tax-free and penalty-free at any time, with no reason required, at least once per month. Once the $2,500 cap is reached, additional contributions automatically roll into the employee's Roth retirement account. This is specifically designed for ALICE workers who need liquid emergency savings before they can psychologically commit to locking money in retirement. The employer bears no direct cost (contributions are employee-funded) beyond recordkeeper setup. Employer may match PLESA contributions as if they were elective deferrals.",
    vendors: ["Vestwell (vestwell.com) - PLESA-capable platform", "Fidelity Investments (fidelity.com)", "Principal Financial (principal.com)"],
    resources: ["congress.gov/bill/117th-congress/house-bill/2954 (SECURE 2.0 Act, Sec. 127)", "dol.gov/agencies/ebsa/about-ebsa/our-activities/resource-center/fact-sheets/pension-linked-emergency-savings-accounts", "irs.gov/retirement-plans/plan-sponsor/pension-linked-emergency-savings-accounts"] },
  29: { how: "SECURE 2.0 Section 110 (effective 2024) allows employers to treat an employee's qualified student loan payments as elective deferrals for purposes of the employer match in a 401(k), 403(b), SIMPLE IRA, or governmental 457(b) plan. An employee repaying $500/month in student loans would receive the same employer match as if they had deferred $500/month into the retirement plan, even if they defer $0 to the plan itself. The employee must certify their loan payments annually. The employer match goes into the retirement plan as usual. There is no additional employer cost if the employer already provides a match, because the match replaces forgone match dollars, not additional ones. This is transformative for workers under 35 who have been forgoing employer match for years because their student loan payments consumed their cash flow. Pairs powerfully with Section 127 tuition/loan assistance: the employer pays $5,250/yr tax-free toward the loan AND matches the employee's own payments into the retirement plan.",
    vendors: ["Vestwell (vestwell.com)", "Fidelity Investments (fidelity.com)", "Principal Financial (principal.com)"],
    resources: ["congress.gov/bill/117th-congress/house-bill/2954 (SECURE 2.0 Act, Sec. 110)", "irs.gov/retirement-plans/secure-2-0-act-of-2022-provision-index", "shrm.org (search: SECURE 2.0 student loan matching)"] },
};

function LibraryTab() {
  const [filter, setFilter] = useState("all");
  const [showFAQ, setShowFAQ] = useState(false);
  const [search, setSearch] = useState("");
  const cats = ["Retirement","Health & Wellness","Income Protection","Family & Caregiving","Education & Financial Wellness","Maine Programs"];
  const searchLower = search.toLowerCase();
  const list = B.filter(b => {
    if (search && !b.n.toLowerCase().includes(searchLower) && !b.desc.toLowerCase().includes(searchLower) && !b.irc.toLowerCase().includes(searchLower) && !(LIB[b.id]?.how||"").toLowerCase().includes(searchLower)) return false;
    if (filter === "all") return true;
    if (filter === "maine") return b.maine;
    if (filter === "starter") return b.starter;
    return b.cat === filter;
  }).sort((a, b) => a.n.localeCompare(b.n));
  return (
    <div className="max-w-5xl mx-auto py-8 sm:py-12 px-4 sm:px-6">
      <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2" style={{ fontFamily: "Georgia,serif" }}>Benefits Reference Library</h1>
      <p className="text-gray-500 mb-4">Detailed technical descriptions, recommended vendors, and public resources for every benefit.</p>

      {/* Search */}
      <div className="mb-4">
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search benefits by name, IRC section, or keyword..." className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-teal-600" />
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {[{ id: "all", l: "All" }, { id: "starter", l: "Starter Stack" }, { id: "maine", l: "Maine Programs" }, ...cats.map(c => ({ id: c, l: c }))].map(f => (
          <button key={f.id} onClick={() => { setFilter(f.id); setShowFAQ(false); }} className={cx("px-3 py-1.5 rounded-full text-xs font-medium border transition", filter === f.id && !showFAQ ? "text-white border-gray-800" : "text-gray-600 border-gray-300 hover:border-gray-400")} style={filter === f.id && !showFAQ ? { background: T } : {}}>{f.l}</button>
        ))}
        <button onClick={() => setShowFAQ(!showFAQ)} className={cx("px-3 py-1.5 rounded-full text-xs font-medium border transition", showFAQ ? "text-white border-amber-700 bg-amber-600" : "text-amber-700 border-amber-300 hover:border-amber-400")}>Non-Tax-Advantaged FAQ</button>
      </div>

      {showFAQ ? (
        <div className="space-y-3">
          <Tip>These benefits are commonly requested but are NOT tax-advantaged (or have limited tax advantages). They may still be worth offering but won't generate the same FICA savings.</Tip>
          {NON_TAX_FAQ.map((f, i) => (
            <div key={i} className="bg-white border border-gray-200 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2"><span className="text-sm font-bold text-gray-900">{f.name}</span><span className={cx("text-xs px-2 py-0.5 rounded font-medium", f.status.includes("Taxable") ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700")}>{f.status}</span></div>
              <p className="text-sm text-gray-600">{f.note}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-6">{list.length === 0 ? <p className="text-center text-sm text-gray-400 py-8">No benefits match your search.</p> : (() => {
          // Group by category, preserving alphabetical order within groups
          const CAT_ORDER = ["Health & Wellness","Retirement","Income Protection","Family & Caregiving","Education & Financial Wellness","Maine Programs"];
          const grouped = {};
          list.forEach(b => { if (!grouped[b.cat]) grouped[b.cat] = []; grouped[b.cat].push(b); });
          const orderedCats = (filter !== "all" && filter !== "starter" && filter !== "maine" && cats.includes(filter))
            ? [filter]
            : CAT_ORDER.filter(c => grouped[c]);
          return orderedCats.map(cat => (
            <div key={cat}>
              <div className="flex items-center gap-2 mb-2 mt-2"><div className="h-px flex-1 bg-gray-200" /><span className="text-xs font-bold uppercase tracking-wider text-gray-400 px-2">{cat}</span><div className="h-px flex-1 bg-gray-200" /></div>
              <div className="space-y-3">{grouped[cat].map(b => {
          const lib = LIB[b.id];
          // Related benefits logic
          const RELATED = {
            1:[5,6,4,14], 2:[29,28,1], 3:[29,28,1], 4:[1,5], 5:[1,4], 6:[1,19], 7:[1,5,4],
            8:[7], 9:[10], 10:[9,11,24], 11:[10,12], 12:[11], 13:[29,15], 14:[1],
            15:[16,22,26], 16:[15,28,22], 19:[6,11], 20:[2,7], 21:[27,2], 22:[15,26],
            23:[6,19], 24:[10], 26:[22,15], 27:[2,21,3], 28:[2,16], 29:[2,13]
          };
          const related = (RELATED[b.id]||[]).map(rid => B.find(x => x.id === rid)).filter(Boolean);

          // Parse vendor string to extract URL
          const parseVendor = (v) => {
            const match = v.match(/\(([^)]+\.[a-z]{2,}[^)]*)\)/);
            return match ? { name: v.replace(/\s*\([^)]+\.[a-z]{2,}[^)]*\)/, "").trim(), url: match[1] } : { name: v, url: null };
          };

          // Parse resource to make it a link
          const parseResource = (r) => {
            const cleaned = r.replace(/\s*\(.*\)$/, "");
            const isUrl = /^[a-z].*\.[a-z]{2,}/.test(cleaned);
            return { label: r, url: isUrl ? "https://" + cleaned : null };
          };

          return (
            <details key={b.id} className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <summary className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-bold text-gray-900">{b.n}</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-gray-500 flex-shrink-0 ml-2">
                  <span className="bg-gray-100 px-2 py-0.5 rounded hidden sm:inline">{b.cat}</span>
                  <span className={cx("font-semibold", b.cx === "Low" ? "text-emerald-600" : b.cx === "High" ? "text-red-600" : "text-amber-600")}>{b.cx}</span>
                  <span className="hidden sm:inline">{b.irc}</span>
                </div>
              </summary>
              <div className="border-t border-gray-100">
                {/* Key facts at a glance */}
                <div className="px-4 pt-4 pb-2">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="bg-gray-50 rounded-lg p-2 text-center"><div className="text-xs text-gray-400">Complexity</div><div className={cx("text-sm font-bold", b.cx === "Low" ? "text-emerald-600" : b.cx === "High" ? "text-red-600" : "text-amber-600")}>{b.cx}</div></div>
                    <div className="bg-gray-50 rounded-lg p-2 text-center"><div className="text-xs text-gray-400">ALICE Impact</div><div className="text-sm font-bold" style={{color:G}}>{"★".repeat(b.ai)}{"☆".repeat(5-b.ai)}</div></div>
                    <div className="bg-gray-50 rounded-lg p-2 text-center"><div className="text-xs text-gray-400">Tax Code</div><div className="text-sm font-bold text-gray-700">{b.irc}</div></div>
                    <div className="bg-gray-50 rounded-lg p-2 text-center"><div className="text-xs text-gray-400">EE Value</div><div className="text-sm font-bold" style={{color:A}}>{b.ev > 0 ? fmt(b.ev) + "/yr" : b.isIncentive ? "Credit" : "Varies"}</div></div>
                  </div>
                </div>

                {/* How it works */}
                <div className="p-4 pt-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">How It Works</h4>
                  <p className="text-sm text-gray-700 leading-relaxed">{lib?.how || b.desc}</p>
                </div>

                {/* ROI */}
                <div className="px-4 pb-3">
                  <div className="bg-teal-50 rounded-lg p-3">
                    <p className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: G }}>ROI / ALICE Impact</p>
                    <p className="text-sm" style={{ color: G }}>{b.roi}</p>
                  </div>
                </div>

                {/* Vendors - with clickable links */}
                {lib?.vendors && (
                  <div className="px-4 pb-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">Vendors to Explore</h4>
                    <p className="text-xs text-gray-400 mb-2">These are vendors commonly used by Maine employers. Inclusion is not an endorsement. Contact Lebel & Harriman for personalized vendor recommendations.</p>
                    <div className="space-y-1.5">{lib.vendors.map((v, i) => {
                      const pv = parseVendor(v);
                      return (
                        <div key={i} className="flex items-center gap-2 text-sm">
                          <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: G }} />
                          <span className="text-gray-800 font-medium">{pv.name}</span>
                          {pv.url && <a href={"https://"+pv.url} target="_blank" rel="noopener noreferrer" className="text-xs text-teal-600 hover:text-teal-800 underline">{pv.url}</a>}
                        </div>
                      );
                    })}</div>
                  </div>
                )}

                {/* Resources - with clickable links */}
                {lib?.resources && (
                  <div className="px-4 pb-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Public Resources</h4>
                    <div className="flex flex-wrap gap-2">{lib.resources.map((r, i) => {
                      const pr = parseResource(r);
                      return pr.url ? (
                        <a key={i} href={pr.url} target="_blank" rel="noopener noreferrer" className="text-xs bg-teal-50 text-teal-700 hover:bg-teal-100 px-2.5 py-1.5 rounded transition flex items-center gap-1">
                          <span>{pr.label}</span><span className="text-teal-400">{"\u2197"}</span>
                        </a>
                      ) : (
                        <span key={i} className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1.5 rounded">{pr.label}</span>
                      );
                    })}</div>
                  </div>
                )}

                {/* Related benefits */}
                {related.length > 0 && (
                  <div className="px-4 pb-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Works Well With</h4>
                    <div className="flex flex-wrap gap-2">{related.map(rb => (
                      <span key={rb.id} className="text-xs bg-blue-50 text-blue-700 px-2.5 py-1.5 rounded font-medium">{rb.n}</span>
                    ))}</div>
                  </div>
                )}

                {/* Bottom bar */}
                <div className="bg-gray-50 px-4 py-2.5 flex items-center justify-between">
                  <div className="flex flex-wrap gap-3 text-xs text-gray-500">
                    <span>{b.cat}</span>
                    {b.maine && <span className="font-medium" style={{color:"#276749"}}>{typeof b.maine === "string" ? b.maine : "Maine"}</span>}
                  </div>
                  <a href="https://lebelharriman.com" target="_blank" rel="noopener noreferrer" className="text-xs font-medium hover:underline" style={{color:G}}>Questions? Talk to L&H {"\u2192"}</a>
                </div>
              </div>
            </details>
          );
        })}</div>
            </div>
          ));
        })()}</div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   COMPLIANCE TAB (comprehensive)
   ═══════════════════════════════════════════════════════════════ */

const COMPLIANCE_AREAS = [
  { id:"pfml", title:"Maine PFML", urgency:"high", icon:"\u{1F6A8}",
    dates:[
      {d:"Jan 1",r:"New benefit year begins. Q4 wage report + premium payment due by Jan 31."},
      {d:"Apr 1, Jul 1, Oct 1",r:"Quarterly wage reporting + premium payment due end of month following quarter."},
      {d:"May 1, 2026",r:"Benefits go live. Employees may begin taking paid family and medical leave."},
      {d:"Ongoing",r:"Workplace poster must be displayed. Written notice to new hires within 30 days of start. Report employee contributions in W-2 Box 14."},
    ],
    requirements:[
      "Register in Maine Paid Leave Contributions Portal (pfml.maine.gov/contributions)",
      "Withhold 0.5% of wages from employees and contribute employer 0.5% share",
      "Employers with <15 employees are exempt from employer share but must still collect/remit employee share",
      "Provide written notice to all new employees within 30 days of hire",
      "Display PFML workplace poster in a conspicuous location",
      "Cannot require employees to exhaust other PTO before or during PFML leave",
      "Job protection applies after 120 days of employment",
      "Report employee premium contributions in W-2 Box 14",
      "Tax treatment per IRS Revenue Ruling 2025-4: family leave benefits on 1099-G (taxable); medical leave follows premium-split rules",
    ],
    pitfalls:[
      {title:"Requiring PTO exhaustion before PFML", desc:"Maine law explicitly prohibits requiring employees to use accrued PTO, vacation, or sick time before or during PFML leave. You may allow it at the employee's option, but cannot mandate it. Many employers carry over language from FMLA policies that conflicts with this rule.", severity:"high"},
      {title:"Missing the poster and notice requirements", desc:"The workplace poster must be physically displayed, not just emailed. New hire notices must be provided within 30 days, in writing, in the employee's primary language if reasonably available. A verbal mention during orientation does not satisfy this.", severity:"med"},
      {title:"Failing to coordinate with existing STD/LTD", desc:"If you maintain separate STD/LTD coverage, benefits may overlap with PFML. Review elimination periods, benefit offsets, and concurrent leave tracking. Carriers like Unum, The Hartford, and MetLife offer integrated PFML/STD/LTD administration.", severity:"high"},
      {title:"Not filing quarterly wage reports on time", desc:"Quarterly wage reports and premium payments are due by the end of the month following each quarter. Late filings may result in penalties and interest. Set calendar reminders for Apr 30, Jul 31, Oct 31, and Jan 31.", severity:"med"},
      {title:"Incorrect W-2 reporting", desc:"Employee PFML premium contributions must be reported in Box 14 of the W-2. The label should read 'ME PFML.' Failure to report correctly can trigger employee confusion during tax filing and potential IRS inquiries.", severity:"med"},
      {title:"Not deciding between state and private plan", desc:"Private plan applications require a $500 fee per FEIN and take time to process. If you want to integrate PFML with existing STD/LTD coverage, you need to apply well before May 2026. Waiting too long defaults you to the state plan.", severity:"high"},
    ],
    resources:["maine.gov/paidleave","pfml.maine.gov/contributions","IRS Revenue Ruling 2025-4"]
  },
  { id:"retirement", title:"Retirement Plans (401k / 403b / SIMPLE IRA)", urgency:"med", icon:"\u{1F4B0}",
    dates:[
      {d:"Jan 1",r:"New plan year begins (calendar year plans). Updated contribution limits take effect."},
      {d:"Mar 15",r:"Deadline for employer contributions to be deductible on prior-year corporate tax return (calendar-year S-corps and partnerships)."},
      {d:"Apr 15",r:"Deadline for employer contributions to be deductible on prior-year corporate tax return (calendar-year C-corps)."},
      {d:"Jul 31",r:"Form 5500 filing deadline for calendar-year plans. Extension to Oct 15 via Form 5558."},
      {d:"Oct 1",r:"Deadline to establish a new SIMPLE IRA for current tax year."},
      {d:"Nov 2 - Dec 31",r:"SIMPLE IRA: 60-day employee notification period for next plan year."},
      {d:"Dec 1",r:"Safe Harbor 401(k): deadline to provide Safe Harbor notice (30-90 days before plan year start for calendar-year plans)."},
      {d:"Ongoing",r:"Deposit employee deferrals as soon as reasonably possible (DOL guidance: generally 3-7 business days for small plans). Provide quarterly benefit statements. Monitor fiduciary obligations."},
    ],
    requirements:[
      "MAINE RETIREMENT MANDATE: Employers with 5+ employees must offer a qualified retirement plan or enroll in MERIT. Registration deadlines have passed; penalties began July 1, 2025.",
      "MERIT alternative: Employers who offer a 401(k), 403(b), SIMPLE IRA, SEP IRA, or other qualified plan must certify their exemption at meritsaves.org",
      "Written plan document and Summary Plan Description (SPD)",
      "Annual Form 5500 filing (401(k)/403(b) with ERISA coverage). Plans with 100+ participants need independent audit.",
      "Fidelity bond: minimum 10% of plan assets, at least $1,000, up to $500,000",
      "Participant fee disclosures (404a-5) provided annually",
      "Quarterly benefit statements to participants",
      "Safe Harbor notice: 30-90 days before plan year start",
      "SIMPLE IRA: 60-day employee notification period before plan year",
      "Timely deposit of employee deferrals (DOL considers 3-7 business days reasonable for small plans)",
      "Prudent selection and monitoring of investment options (ERISA 404(c) compliance for participant-directed plans)",
      "Annual nondiscrimination testing (unless Safe Harbor or SIMPLE)",
    ],
    pitfalls:[
      {title:"MERIT: defaulting to the state plan or failing to register", desc:"Even if you offer your own retirement plan, you must register at meritsaves.org and certify your exemption. Failure to register triggers penalties ($20-$100/EE) regardless. If you don't have a plan, MERIT satisfies the mandate at zero cost but limits employees to $7,000/yr with no employer match. With SECURE 2.0 tax credits covering up to 100% of startup costs for small plans, a 401(k) is often cheaper than expected and far more powerful for retention.", severity:"high"},
      {title:"Late deposit of employee deferrals", desc:"This is the #1 DOL audit finding for small plans. Employee deferrals must be deposited as soon as administratively feasible, not when the employer 'gets around to it.' The DOL's safe harbor is 7 business days for small plans. Late deposits trigger prohibited transaction corrections, excise taxes, and Form 5330 filing. Set up automated payroll-to-recordkeeper transfers.", severity:"high"},
      {title:"Missing Form 5500 deadline", desc:"Late filing penalties are $250/day up to $150,000. The IRS and DOL both impose penalties. If you miss Jul 31, file Form 5558 for an automatic extension to Oct 15. If you've never filed, the DOL's Delinquent Filer Voluntary Compliance Program (DFVCP) reduces penalties significantly.", severity:"high"},
      {title:"Failing to provide Safe Harbor notice on time", desc:"The notice must be provided 30-90 days before the plan year starts. For calendar-year plans, that means between Oct 2 and Dec 1. Missing this window can disqualify the Safe Harbor, requiring retroactive ADP/ACP testing and potential corrective contributions.", severity:"high"},
      {title:"Not monitoring investment fees as fiduciary", desc:"ERISA requires fiduciaries to act prudently. This includes periodically benchmarking plan investment fees against comparable options. If your plan has revenue-sharing funds charging 1.5% when index alternatives charge 0.05%, that's a fiduciary risk. Review fees at least annually.", severity:"med"},
      {title:"Excluding eligible employees", desc:"Coverage testing failures and eligibility errors are common DOL findings. Part-time employees who work 1,000+ hours in a year may be eligible. Review your plan's eligibility provisions annually and ensure payroll is correctly identifying eligible employees.", severity:"med"},
      {title:"SIMPLE IRA: offering another retirement plan simultaneously", desc:"An employer generally cannot maintain a SIMPLE IRA and another qualified retirement plan (401(k), SEP, etc.) for the same employees in the same year. If you're transitioning from SIMPLE IRA to 401(k), the SIMPLE must terminate before the 401(k) begins, typically requiring a Jan 1 to Jan 1 transition.", severity:"med"},
    ],
    resources:["meritsaves.org","irs.gov/retirement-plans/401k-plans","irs.gov/retirement-plans/401k-plan-fix-it-guide","dol.gov/agencies/ebsa/employers-and-advisers/plan-administration-and-compliance","irs.gov/retirement-plans/choosing-a-retirement-plan-simple-ira-plan","lebelharriman.com/retirement-regulatory-update-what-maine-employers-need-to-know-in-2025"]
  },
  { id:"health", title:"Health Plans, HSA, FSA & Section 125", urgency:"med", icon:"\u{2695}\uFE0F",
    dates:[
      {d:"Jan 31",r:"W-2 distribution. Report employer-sponsored health coverage cost in Box 12, Code DD (250+ employee employers). HSA contributions in Box 12, Code W."},
      {d:"Feb 28 / Mar 31",r:"ACA reporting: Forms 1094-C and 1095-C due to IRS (paper Feb 28 / electronic Mar 31). Forms 1095-C due to employees by Mar 2."},
      {d:"Mar 1",r:"Section 125 plan amendments due for calendar-year plans. FSA grace period ends (if applicable)."},
      {d:"Oct-Nov",r:"Open enrollment. Update Section 125 elections, plan documents, and SPDs for new plan year."},
      {d:"Dec 31",r:"FSA plan year ends (calendar year). Run-out period begins (typically 60-90 days for claims incurred during plan year)."},
      {d:"Ongoing",r:"HSA eligibility monitoring (HDHP enrollment, no disqualifying coverage). COBRA notices within 14-44 days of qualifying events."},
    ],
    requirements:[
      "Section 125: Written plan document, annual nondiscrimination testing, irrevocable elections except for qualifying life events",
      "ACA (50+ FTEs): Forms 1094-C/1095-C to IRS and employees annually. Offer MEC to 95% of FT employees.",
      "ACA affordability: employee self-only premium cannot exceed 9.02% (2025) of household income. Use safe harbors: W-2, Rate of Pay, or FPL.",
      "HSA: Verify HDHP enrollment before allowing contributions. Report employer contributions on W-2 Box 12, Code W.",
      "FSA: Uniform coverage rule (full annual election available from day one). Choose carryover ($640) OR grace period (2.5 months), not both.",
      "COBRA: Applicable to employers with 20+ employees. Maine mini-COBRA for <20. Initial notice at enrollment, election notice within 14-44 days of qualifying event.",
      "HIPAA privacy and security compliance for all health plan data",
      "Mental Health Parity (MHPAEA): ensure mental health/substance use benefits are not more restrictive than medical/surgical benefits",
    ],
    pitfalls:[
      {title:"Pairing a general-purpose FSA with an HSA", desc:"An employee cannot have both a general-purpose Healthcare FSA and an HSA in the same year. If you offer both, the FSA must be limited-purpose (dental and vision only) for HSA-eligible employees. This is one of the most common compliance errors and results in HSA ineligibility.", severity:"high"},
      {title:"Missing ACA reporting deadlines (50+ FTE employers)", desc:"Forms 1094-C and 1095-C carry automatic penalties: $310 per form (2025), up to $3,783,500 per employer. The IRS has shown no appetite for waiving these penalties. Electronic filing is required for 10+ forms. Use a TPA or payroll provider that handles this.", severity:"high"},
      {title:"Not running Section 125 nondiscrimination tests", desc:"Three tests apply: eligibility test, benefits test, and key employee concentration test. If your plan disproportionately benefits HCEs or key employees, the excess benefits become taxable. Most TPAs run these tests annually as part of their service.", severity:"med"},
      {title:"Allowing mid-year FSA/HSA election changes without a qualifying life event", desc:"Section 125 elections are irrevocable for the plan year unless the employee experiences a qualifying life event per Treasury Reg. 1.125-4 (marriage, birth, divorce, loss of coverage, etc.). Allowing changes outside these events invalidates the pre-tax treatment.", severity:"med"},
      {title:"Exceeding HSA contribution limits", desc:"The combined employer + employee HSA contribution cannot exceed the annual limit ($4,300 individual / $8,550 family for 2025). Excess contributions are subject to a 6% excise tax. Monitor mid-year coverage changes that affect limits (e.g., employee switches from family to self-only HDHP).", severity:"med"},
      {title:"COBRA timing violations", desc:"The election notice must be provided within 14 days of the plan administrator receiving notice of a qualifying event (employer has 30 days to notify plan administrator). Qualified beneficiaries have 60 days to elect. Failure to provide timely notice exposes the employer to $110/day excise tax per affected beneficiary.", severity:"high"},
    ],
    resources:["irs.gov/affordable-care-act/employers","irs.gov/publications/p969","irs.gov/pub/irs-pdf/p15b.pdf","dol.gov/general/topic/health-plans/cobra","healthcare.gov/small-businesses"]
  },
  { id:"life-disability", title:"Group Life, STD/LTD & Leave", urgency:"low", icon:"\u{1F6E1}\uFE0F",
    dates:[
      {d:"Jan 31",r:"W-2: Report imputed income for group term life >$50K in Boxes 1, 3, 5 (using IRS Table I)."},
      {d:"Ongoing",r:"Track FMLA eligibility (50+ employees within 75 miles, 1,250 hours in prior 12 months). Coordinate FMLA, PFML, STD/LTD, and ADA leave."},
    ],
    requirements:[
      "Group Term Life (IRC 79): Imputed income calculated using IRS Table I for coverage exceeding $50,000. Reported on W-2.",
      "STD/LTD: Tax treatment determined by premium payment structure. Document who pays what clearly in plan documents.",
      "FMLA: Applicable to employers with 50+ employees. 12 weeks unpaid, job-protected leave. Track eligibility carefully.",
      "Maine Earned Paid Leave: Track accrual (1 hr per 40 hrs worked) from day one. Available for use after 120 days. Cannot require reason or shift coverage.",
      "ADA reasonable accommodation: interactive process required when disability-related leave is requested",
    ],
    pitfalls:[
      {title:"Not calculating imputed income for group life over $50K", desc:"If employer-paid group term life exceeds $50,000, the cost of coverage above that amount (using IRS Table I rates, which are age-banded) must be included in the employee's W-2 as imputed income. The rates increase significantly after age 65 ($1.27/mo per $1,000 at 65-69 vs $0.08 at 25-29). Many employers simply cap coverage at $50K to avoid this entirely.", severity:"med"},
      {title:"Having employer-paid LTD (benefits become taxable)", desc:"When the employer pays LTD premiums, the disability benefits are taxable income to the employee when they need them most. The split-funded approach (employer pays STD, employee pays LTD post-tax) ensures LTD benefits are received tax-free. Review your current structure before renewal.", severity:"med"},
      {title:"Failing to coordinate FMLA, PFML, STD, LTD, and ADA", desc:"These five programs can run concurrently, sequentially, or in various combinations depending on the situation. Without a clear coordination policy, you risk extending more leave than required, creating inconsistent treatment, or violating one program while complying with another. Create a leave coordination matrix and train managers.", severity:"high"},
      {title:"Requiring a reason for Maine Earned Paid Leave", desc:"Maine law allows employees to use earned paid leave for any reason. Employers cannot require the employee to state why. You may require up to 4 weeks' notice for foreseeable absences, but you cannot require a reason or require the employee to find coverage for their shift.", severity:"med"},
      {title:"Not offering COBRA or conversion on group life at termination", desc:"Group term life policies typically include a conversion privilege allowing departing employees to convert to an individual policy within 30-31 days. Failure to notify employees of this right can result in claims against the employer.", severity:"low"},
    ],
    resources:["irs.gov/pub/irs-pdf/p15b.pdf","dol.gov/agencies/whd/fmla","maine.gov/labor/labor_laws/earnedpaidleave","askjan.org (ADA accommodation guidance)"]
  },
  { id:"maine-incentives", title:"Maine Tax Incentives (ETIF, PTDZ, Dirigo)", urgency:"med", icon:"\u{1F3DB}\uFE0F",
    dates:[
      {d:"Before project announcement",r:"ETIF: Submit 'But For' letter to DECD before any public announcement of expansion/hiring."},
      {d:"Mar 15",r:"ETIF annual report due to DECD. Maintain W-2, health insurance, and retirement documentation."},
      {d:"Jul (approx)",r:"ETIF reimbursement processed by Maine Revenue Services."},
      {d:"Ongoing",r:"Maintain documentation for all qualifying positions: W-2s, group health enrollment, retirement plan participation, county wage comparisons."},
    ],
    requirements:[
      "ETIF: 5+ net new FT employees within 2 calendar years. Above-county-average wages. Group health + ERISA retirement plan access.",
      "ETIF: 'But For' letter must be submitted BEFORE any public announcement (press release, social media, job posting mentioning expansion)",
      "PTDZ: Qualifying sectors include manufacturing, IT, financial services, biotech, and businesses with 60%+ out-of-state revenue",
      "Dirigo: Certification through DECD required. 10%/5% capital credit (outside/inside Cumberland-Sagadahoc-York). $2,000/EE for qualified training.",
      "All programs: retail-only and certain nonprofit employers are NOT eligible for ETIF",
    ],
    pitfalls:[
      {title:"Submitting the 'But For' letter after announcing the project", desc:"This is the most common and most costly ETIF mistake. The 'But For' letter must be submitted to DECD before any public communication about the expansion, hiring, or project. A press release, LinkedIn post, or even a job posting that references 'expanding our operations' can disqualify the application. Submit the letter first, then announce.", severity:"high"},
      {title:"Not maintaining adequate documentation", desc:"DECD and MRS can audit ETIF claims. You must maintain records proving each qualifying position meets the wage threshold (above county average), has access to group health insurance, and has access to an ERISA-qualified retirement plan. Keep W-2s, benefit enrollment records, and retirement plan participation records for every qualifying employee.", severity:"med"},
      {title:"Confusing gross wages with total compensation for ETIF", desc:"The 'above county average' test uses total income, which includes wages, bonuses, and certain employer benefit contributions. Calculate carefully using DECD's methodology, not just base salary.", severity:"med"},
      {title:"Forgetting that ETIF requires a retirement plan", desc:"ETIF qualification requires access to an ERISA-qualified retirement plan (401(k), 403(b), or certain SIMPLE IRAs). If you don't have a retirement plan in place, you cannot qualify for ETIF. This is often the trigger for employers to establish their first 401(k).", severity:"med"},
    ],
    resources:["maine.gov/decd/business-development/financial-incentives-resources/employment-tax-increment-financing","maine.gov/decd/business-development/tax-incentives-credit/pine-tree-development-zones"]
  },
  { id:"education", title:"Educational Assistance & Student Loans (IRC 127)", urgency:"low", icon:"\u{1F393}",
    dates:[
      {d:"Ongoing",r:"Maintain written plan document. Monitor $5,250 annual per-employee cap. Track HCE concentration (no more than 5% of benefits to >5% owners)."},
      {d:"Oct-Nov",r:"Open enrollment: distribute SLRTC worksheet to employees. Promote during recruiting."},
    ],
    requirements:[
      "Written plan document required (separate from other benefit plan documents)",
      "Cannot discriminate in favor of HCEs. No more than 5% of total benefits to shareholders/5%+ owners.",
      "$5,250 annual per-employee cap (shared between tuition and student loan repayment). Permanently extended by P.L. 119-21.",
      "Student loan payments: employer can pay directly to lender or reimburse employee. Both qualify.",
      "No requirement that education be job-related (unlike IRC 132 working condition fringe)",
      "Report amounts exceeding $5,250 as taxable wages on W-2",
    ],
    pitfalls:[
      {title:"Not having a written plan document", desc:"Unlike some informal benefits, Section 127 requires a written plan document. A verbal policy or line item in the employee handbook is not sufficient. The document must specify eligible expenses, the benefit amount, and the nondiscrimination rules. Many employers assume their 'tuition reimbursement policy' qualifies but it doesn't meet the IRC 127 requirements.", severity:"med"},
      {title:"Exceeding the 5% owner/shareholder concentration limit", desc:"If more than 5% of Section 127 benefits go to individuals who own more than 5% of the business, the entire plan fails nondiscrimination. In a small company where the owner uses tuition assistance, this is easy to trigger. Monitor annually.", severity:"med"},
      {title:"Opportunity: coordinating employer loan repayment with Maine SLRTC", desc:"Structure it so the employer pays directly to the lender (qualifies for Section 127 exclusion), and the employee claims the Maine SLRTC on their own additional personal payments. The employee gets a tax-free employer benefit PLUS up to $2,500/yr state tax credit on their own payments. Include the SLRTC worksheet in every new hire packet and promote during open enrollment.", severity:"low"},
    ],
    resources:["irs.gov/pub/irs-pdf/p15b.pdf","irs.gov/newsroom/tax-benefits-for-education","maine.gov/revenue/taxes/tax-relief-credits-programs/income-tax-credits/student-loan-repayment-tax-credit","liveandworkinmaine.com/opportunity-maine"]
  },
];

function CalendarTab() {
  const [expanded, setExpanded] = useState(null);
  const toggle = id => setExpanded(p => p === id ? null : id);

  return (
    <div className="max-w-4xl mx-auto py-8 sm:py-12 px-4 sm:px-6">
      <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2" style={{ fontFamily: "Georgia,serif" }}>Compliance Guide & Calendar</h1>
      <p className="text-gray-500 mb-4">Key dates, requirements, and pitfalls for Maine employers managing tax-advantaged benefits</p>
      <Tip>The Package Builder shows a personalized compliance calendar based on your selected benefits. This page covers all compliance areas with detailed requirements and common pitfalls to avoid.</Tip>

      <div className="space-y-3 mt-8">
        {COMPLIANCE_AREAS.map(area => {
          const isOpen = expanded === area.id;
          return (
            <div key={area.id} className={cx("border rounded-xl overflow-hidden transition-all", area.urgency === "high" ? "border-red-200" : "border-gray-200")}>
              {/* Header */}
              <button onClick={() => toggle(area.id)} className={cx("w-full flex items-center gap-4 p-5 text-left transition-all", isOpen ? "bg-gray-50" : "bg-white hover:bg-gray-50")}>
                <span className="text-xl">{area.icon}</span>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold text-gray-900">{area.title}</span>
                    {area.urgency === "high" && <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-semibold">Action Required</span>}
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">{area.dates.length} key dates | {area.pitfalls.length} pitfalls to avoid | {area.requirements.length} requirements</p>
                </div>
                <span className={cx("text-gray-400 transition-transform text-lg", isOpen ? "rotate-180" : "")}>{"\u25BC"}</span>
              </button>

              {/* Expanded content */}
              {isOpen && (
                <div className="px-5 pb-5 space-y-6">
                  {/* Key dates */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: G }}>Key Dates</h4>
                    <div className="space-y-2">
                      {area.dates.map((d, i) => (
                        <div key={i} className="flex gap-3 p-3 bg-gray-50 rounded-lg">
                          <span className="text-sm font-bold text-teal-800 w-28 flex-shrink-0">{d.d}</span>
                          <span className="text-sm text-gray-700">{d.r}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Requirements */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: G }}>Requirements</h4>
                    <ul className="space-y-1.5">
                      {area.requirements.map((r, i) => (
                        <li key={i} className="flex gap-2 text-sm text-gray-700">
                          <span className="text-teal-600 flex-shrink-0 mt-0.5">-</span>
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Pitfalls */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider mb-3 text-red-700">Compliance Pitfalls & Key Considerations</h4>
                    <div className="space-y-3">
                      {area.pitfalls.map((p, i) => (
                        <div key={i} className={cx("rounded-lg p-4 border", p.severity === "high" ? "bg-red-50 border-red-200" : p.severity === "med" ? "bg-amber-50 border-amber-200" : "bg-gray-50 border-gray-200")}>
                          <div className="flex items-center gap-2 mb-1">
                            <span className={cx("text-xs font-bold px-1.5 py-0.5 rounded", p.severity === "high" ? "bg-red-200 text-red-800" : p.severity === "med" ? "bg-amber-200 text-amber-800" : "bg-gray-200 text-gray-700")}>
                              {p.severity === "high" ? "HIGH RISK" : p.severity === "med" ? "MODERATE" : "LOW"}
                            </span>
                            <span className="text-sm font-bold text-gray-900">{p.title}</span>
                          </div>
                          <p className="text-sm text-gray-700 mt-1">{p.desc}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Resources */}
                  {area.resources && (
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: G }}>Resources</h4>
                      <div className="flex flex-wrap gap-2">
                        {area.resources.map((r, i) => {
                          const isUrl = /^[a-z].*\.[a-z]{2,}/.test(r.replace(/\s*\(.*\)$/, ""));
                          const cleanUrl = r.replace(/\s*\(.*\)$/, "");
                          return isUrl ? (
                            <a key={i} href={"https://" + cleanUrl} target="_blank" rel="noopener noreferrer" className="text-xs bg-teal-50 text-teal-700 hover:bg-teal-100 px-2.5 py-1.5 rounded transition flex items-center gap-1"><span>{r}</span><span className="text-teal-400">{"\u2197"}</span></a>
                          ) : (
                            <span key={i} className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1.5 rounded">{r}</span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   FEEDBACK TAB
   ═══════════════════════════════════════════════════════════════ */
function FeedbackTab() {
  const [form, setForm] = useState({ name: "", role: "", rating: 0, useful: [], improve: "", missing: "", wouldUse: "", comments: "" });
  const [submitted, setSubmitted] = useState(false);
  const usefulOpts = ["Package Builder", "Cohort Guide", "Benefits Library", "Compliance Guide", "Export Summary (PDF)", "Implementation Roadmap", "Employee Summary", "Scenario Comparison", "Benchmarking", "Industry Recommendations", "Lead Capture / Talk to Advisor", "Existing Benefits Input", "PFML Decision Prompt", "MERIT Decision Prompt"];
  const toggleU = o => setForm(p => ({ ...p, useful: p.useful.includes(o) ? p.useful.filter(x => x !== o) : [...p.useful, o] }));

  const submit = async () => { await saveData("feedback:" + Date.now(), { ...form, submittedAt: Date.now() }); setSubmitted(true); };

  if (submitted) return <div className="max-w-2xl mx-auto py-16 px-6 text-center"><div className="text-5xl mb-4">&#10003;</div><h2 className="text-2xl font-bold mb-3" style={{ fontFamily: "Georgia,serif" }}>Thank you!</h2><p className="text-gray-500">Your feedback helps us improve the tool.</p></div>;

  return (
    <div className="max-w-2xl mx-auto py-8 sm:py-12 px-4 sm:px-6">
      <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2" style={{ fontFamily: "Georgia,serif" }}>Share Your Feedback</h1>
      <p className="text-gray-500 mb-8">Help us improve the ALICE Benefits Advisor.</p>
      <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><label className="block text-xs font-semibold text-gray-600 mb-1">Name (optional)</label><input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-600" /></div>
          <div><label className="block text-xs font-semibold text-gray-600 mb-1">Role</label><input value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value }))} placeholder="e.g. HR Director" className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-600" /></div>
        </div>
        <div><label className="block text-xs font-semibold text-gray-600 mb-2">Overall Rating</label><div className="flex gap-2">{[1, 2, 3, 4, 5].map(n => <button key={n} onClick={() => setForm(p => ({ ...p, rating: n }))} className={cx("w-10 h-10 rounded-lg border-2 text-lg", form.rating >= n ? "border-amber-400 bg-amber-50 text-amber-500" : "border-gray-200 text-gray-300")}>&#9733;</button>)}</div></div>
        <div><label className="block text-xs font-semibold text-gray-600 mb-2">Most useful features</label><div className="flex gap-2 flex-wrap">{usefulOpts.map(o => <button key={o} onClick={() => toggleU(o)} className={cx("px-3 py-1.5 rounded-lg text-xs font-medium border", form.useful.includes(o) ? "border-teal-600 bg-teal-50 text-teal-800" : "border-gray-200 text-gray-600")}>{o}</button>)}</div></div>
        <div><label className="block text-xs font-semibold text-gray-600 mb-1">What would you improve?</label><textarea value={form.improve} onChange={e => setForm(p => ({ ...p, improve: e.target.value }))} rows={2} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-600" /></div>
        <div><label className="block text-xs font-semibold text-gray-600 mb-1">What's missing?</label><textarea value={form.missing} onChange={e => setForm(p => ({ ...p, missing: e.target.value }))} rows={2} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-600" /></div>
        <div><label className="block text-xs font-semibold text-gray-600 mb-1">Would you use this with clients?</label><div className="flex gap-3">{[{ v: "yes", l: "Yes" }, { v: "maybe", l: "Maybe" }, { v: "no", l: "No" }].map(o => <button key={o.v} onClick={() => setForm(p => ({ ...p, wouldUse: o.v }))} className={cx("px-4 py-2 rounded-lg text-sm border", form.wouldUse === o.v ? "border-teal-600 bg-teal-50 text-teal-800 font-medium" : "border-gray-200 text-gray-600")}>{o.l}</button>)}</div></div>
        <div><label className="block text-xs font-semibold text-gray-600 mb-1">Other comments</label><textarea value={form.comments} onChange={e => setForm(p => ({ ...p, comments: e.target.value }))} rows={2} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-600" /></div>
        <button onClick={submit} disabled={!form.rating} className="w-full py-3 rounded-lg font-semibold text-white disabled:opacity-30" style={{ background: T }}>Submit Feedback</button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   APP
   ═══════════════════════════════════════════════════════════════ */
export default function App() {
  const [tab, setTab] = useState("builder");
  const [cohortBuild, setCohortBuild] = useState(null);

  const tabs = [
    { id: "builder", l: "Package Builder" },
    { id: "cohorts", l: "Cohort Guide" },
    { id: "library", l: "Library" },
    { id: "calendar", l: "Compliance" },
    { id: "feedback", l: "Feedback" },
  ];

  // Handle cohort -> builder navigation
  const handleBuildCohort = (cohort) => {
    setCohortBuild(cohort);
    setTab("builder");
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header style={{ background: T }} className="sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between h-14">
          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: A, color: T }}>LH</div>
            <div className="text-white text-xs sm:text-sm font-semibold tracking-wide hidden sm:block">ALICE Benefits Advisor</div>
          </div>
          <div className="flex overflow-x-auto gap-0 -mr-4 sm:mr-0">{tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} className={cx("px-2.5 sm:px-4 py-2 text-xs sm:text-sm whitespace-nowrap transition-all border-b-2 flex-shrink-0", tab === t.id ? "text-white border-amber-500 font-medium" : "text-gray-400 border-transparent hover:text-gray-200")}>{t.l}</button>
          ))}</div>
        </div>
      </header>

      {tab === "builder" && <BuilderTab onNavigate={setTab} cohortBuild={cohortBuild} clearCohortBuild={() => setCohortBuild(null)} />}
      {tab === "cohorts" && <CohortsTab onBuildCohort={handleBuildCohort} />}
      {tab === "library" && <LibraryTab />}
      {tab === "calendar" && <CalendarTab />}
      {tab === "feedback" && <FeedbackTab />}

      <footer className="border-t border-gray-200 bg-white py-6 mt-16">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-xs text-gray-400">ALICE Benefits Advisor | Lebel & Harriman Retirement Advisors | lebelharriman.com</p>
          <p className="text-xs text-gray-400 mt-1">A companion tool to the ALICE Employer Toolkit | United Way of Southern Maine | United For ALICE Maine Partner</p>
          <p className="text-xs text-gray-400 mt-2">This tool provides illustrative estimates for educational purposes only. It is not tax, legal, or benefits advice. Cost projections are approximate and depend on plan design, carrier selection, employee participation, and other factors. Vendor references are illustrative and do not constitute endorsements. IRS limits and Maine statutory references reflect available guidance as of March 2026. Consult a qualified advisor before making benefits decisions.</p>
          <p className="text-xs text-gray-300 mt-2">ALICE data: United Way of Southern Maine, unitedforalice.org. Benchmarks: BLS, SHRM, Mercer (illustrative national estimates).</p>
          <p className="text-xs text-gray-300 mt-1">v3.1 | Updated March 2026</p>
        </div>
      </footer>
    </div>
  );
}
