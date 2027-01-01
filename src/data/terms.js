// What governments take from each project, from signed contracts or published law. Checked 28 December 2026; tax and law changes on 1 January 2027.
// match: "signed" = that project's own published contract; "older" = its contract as first signed, later changes unknown;
// "stand-in" = the project's contract is secret and the country's published terms for new contracts are used instead.
// Shares are the government's part of profit oil or gas. costLimit: most of the income that may repay costs in a year.
export const TERMS = {
  albert: {
    match: "signed", label: "Uganda's 2012 contract for Area 1",
    royalty: [[2500, 0.05], [5000, 0.075], [7500, 0.10], [Infinity, 0.125]],                                  // by barrels a day
    cumulativeRoyalty: [[50, 0.025], [100, 0.05], [150, 0.075], [250, 0.10], [350, 0.125], [Infinity, 0.15]], // by million barrels so far
    costLimit: 0.60, limitAfterRoyalty: true,
    daily: [[5000, 0.45], [10000, 0.475], [20000, 0.525], [30000, 0.575], [40000, 0.625], [Infinity, 0.675]],
    tax: { rate: 0.30, base: "profit" }, windfall: { price: 75, rate: 0.15 }, stake: "Uganda also owns 15% through its state company, not counted here.",
    note: "The two fields sit under several contracts. All output is run through this one. Uganda adds a 15% windfall tax on what companies keep after income tax, in years when the world oil price reaches $75. Limits per contract would lower the government's part slightly.",
    sources: [["Area 1 contract, February 2012", "https://legal-analysis.economia.unitn.it:7500/ContractsTxt/146-uganda-tullow-area-1-psa.txt"], ["PwC Uganda: 30% tax and limit on deductions", "https://www.pwc.com/ug/en/assets/pdf/income-tax-and-public-finance-management-virtual-event-slide-deck.pdf"], ["MRT Tax, Sept 2026: windfall tax", "https://mrt.tax/2026/09/10/pearl-sweet-and-first-oil-an-investors-guide-to-taxation-of-ugandas-oil-and-gas-sector/"]]
  },
  kaminho: {
    match: "older", label: "Angola's 2012 contract for Block 20/11",
    costLimit: 0.50, limitAfterRoyalty: false,
    returns: [[0.15, 0.30], [0.20, 0.40], [0.30, 0.75], [0.40, 0.85], [Infinity, 0.90]],                      // by the companies' yearly return so far, after tax
    tax: { rate: 0.50, base: "profit" }, stake: "Angola's state company also owns 20%, not counted here.",
    note: "Angola has eased these terms. In 2020 it gave Golfinho, one of the two fields, a 25% tax and faster repayment of costs. In 2023 it changed the repayment limit for the block again, but we could not find the new figure. We found nothing for Cameia, the other field. So the real government part is probably lower than shown.",
    // Golfinho's 2020 terms applied to the whole project: the low end of what the government may get. uplift: each dollar of building cost repays as 1.20.
    easier: { label: "If Golfinho's 2020 terms covered the whole project", costLimit: 0.65, costLimitFirst: 0.80, costLimitYears: 4, uplift: 1.20, tax: { rate: 0.25, base: "profit" } },
    sources: [["Block 20/11 contract, 2012", "https://www.resourcecontracts.org/contract/ocds-591adf-0014595575?lang=en"], ["Decree 173/20: Golfinho terms", "https://lex.ao/docs/ministerio-dos-recursos-minerais-petroleo-e-gas/2020/decreto-executivo-n-o-173-20-de-08-de-junho/"], ["Decree 8/23: block limit changed", "https://lex.ao/docs/presidente-da-republica/2023/decreto-legislativo-presidencial-n-o-8-23-de-20-de-outubro/"], ["Mayer Brown: 50% regular tax rate", "https://www.mayerbrown.com/en/insights/publications/2024/11/angola-incremental-production-decree-and-other-ongoing-developments"], ["TotalEnergies: ownership", "https://www.businesswire.com/news/home/20230928492392/en"]]
  },
  bonga_north: {
    match: "stand-in", label: "Nigeria's published terms for new deepwater contracts",
    royalty: [[50000, 0.05], [Infinity, 0.075]], priceRoyalty: [[54.12, 0], [108.24, 0.05], [162.36, 0.10]],
    costLimit: 0.70, limitAfterRoyalty: false,
    cumulative: [[250, 0.30], [500, 0.35], [750, 0.475], [1000, 0.55], [Infinity, 0.65]],                     // by million barrels so far
    tax: { rate: 0.30, base: "income", years: 1 }, stake: "",
    note: "Bonga's own contract was renewed in 2021 and is not public. Two things are left out because we could not confirm how they apply. A tax credit of up to $3 a barrel on the first 150 million barrels would lower the government's part, and a 4% development levy would raise it.",
    sources: [["Nigerian regulator: 2026 round deepwater terms", "https://br2026.nuprc.gov.ng/media/i5fdecf3/2026-guidelines-review-2111206-upload-pdf_final.pdf"], ["Deep offshore tax credit order, 2026", "https://statehouse.gov.ng/wp-content/uploads/2026/08/Deep-OFFSHORE-ORDER-2026.pdf"], ["Nigeria Tax Act 2025: levy", "https://nass.gov.ng/documents/download/11249"], ["Morgan Lewis: 30% tax, no hydrocarbon tax in deep water", "https://www.morganlewis.com/pubs/2021/12/nigeria-overhauls-its-oil-and-gas-laws-with-petroleum-industry-act"]]
  },
  moz_lng: {
    match: "signed", label: "Mozambique's 2006 contract for Area 1",
    royalty: [[Infinity, 0.02]], costLimit: 0.65, limitAfterRoyalty: true, ratio: [[1, 0.10], [2, 0.20], [3, 0.30], [4, 0.50], [Infinity, 0.60]],
    tax: { rate: 0.32, first: 0.24, firstYears: 8, base: "income", years: 4 }, stake: "Mozambique's state company also owns 15%, not counted here.",
    note: "Loan interest is left out.",
    sources: [["Area 1 contract, 2006", "https://resourcecontracts.org/contract/ocds-591adf-3014563630?lang=en"], ["Study of both areas, 2021: tax rates", "https://stopmozgas.org/wp-content/uploads/2022/03/Too-late-to-count-a-financial-analysis-of-Mozambiques-gas-sector.pdf"]]
  }
};
const area4 = {
  match: "signed", label: "Mozambique's 2006 contract for Area 4",
  royalty: [[Infinity, 0.02]], costLimit: 0.75, limitAfterRoyalty: true, ratio: [[1, 0.15], [2, 0.25], [3, 0.35], [4, 0.45], [Infinity, 0.55]],
  tax: { rate: 0.32, first: 0.24, firstYears: 8, base: "income", years: 4 }, stake: "Mozambique's state company also owns 10%, not counted here.",
  note: "Each project is run on its own. In practice projects in one area can share costs, which delays the government's part. Loan interest is left out.",
  sources: [["Area 4 contract, 2006", "https://resourcecontracts.org/contract/ocds-591adf-2561344209?lang=en"], ["CIP, 2026: tax rates and deductions", "https://www.cipmoz.org/wp-content/uploads/2026/05/WHAT-DOES-ROVUMA-GAS-ACTUALLY-BRING-TO-MOZAMBIQUE-2.pdf"]]
};
TERMS.coral_north = area4;
TERMS.rovuma_lng = area4;
export const MATCH_TEXT = { signed: "Signed contract", older: "First contract, may have changed", "stand-in": "Stand-in terms, real ones secret" };
