// What governments take from each project, from signed contracts or published law. Checked 28 December 2026.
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
    tax: { rate: 0.30, base: "profit" }, stake: "Uganda also owns 15% through its state company, not counted here.",
    note: "The two fields sit under several contracts. All output is run through this one. Limits per contract would lower the government's part slightly.",
    sources: [["Area 1 contract, February 2012", "https://legal-analysis.economia.unitn.it:7500/ContractsTxt/146-uganda-tullow-area-1-psa.txt"], ["PwC Uganda: 30% tax and limit on deductions", "https://www.pwc.com/ug/en/assets/pdf/income-tax-and-public-finance-management-virtual-event-slide-deck.pdf"]]
  },
  kaminho: {
    match: "older", label: "Angola's 2012 contract for Block 20/11",
    costLimit: 0.50, limitAfterRoyalty: false,
    returns: [[0.15, 0.30], [0.20, 0.40], [0.30, 0.75], [0.40, 0.85], [Infinity, 0.90]],                      // by the companies' yearly return so far, after tax
    tax: { rate: 0.50, base: "profit" }, stake: "Angola's state company also owns 20%, not counted here.",
    note: "Angola has since offered easier terms to new projects. We found no published record of whether Kaminho got them, so the real government part may be lower.",
    sources: [["Block 20/11 contract, 2012", "https://www.resourcecontracts.org/contract/ocds-591adf-0014595575?lang=en"], ["Mayer Brown: 50% regular tax rate", "https://www.mayerbrown.com/en/insights/publications/2024/11/angola-incremental-production-decree-and-other-ongoing-developments"], ["TotalEnergies: ownership", "https://www.businesswire.com/news/home/20230928492392/en"]]
  },
  bonga_north: {
    match: "stand-in", label: "Nigeria's published terms for new deepwater contracts",
    royalty: [[50000, 0.05], [Infinity, 0.075]], priceRoyalty: [[54.12, 0], [108.24, 0.05], [162.36, 0.10]],
    costLimit: 0.70, limitAfterRoyalty: false,
    cumulative: [[250, 0.30], [500, 0.35], [750, 0.475], [1000, 0.55], [Infinity, 0.65]],                     // by million barrels so far
    tax: { rate: 0.30, base: "income", years: 1 }, stake: "",
    note: "Bonga's own contract was renewed in 2021 and is not public. Smaller levies and any tax credits are left out.",
    sources: [["Nigerian regulator: 2025 round deepwater terms", "https://br2025.nuprc.gov.ng/media/4p1mvyyr/termsheet-for-deep-offshore-pscs-180526.pdf"], ["Morgan Lewis: 30% tax, no hydrocarbon tax in deep water", "https://www.morganlewis.com/pubs/2021/12/nigeria-overhauls-its-oil-and-gas-laws-with-petroleum-industry-act"]]
  },
  moz_lng: {
    match: "signed", label: "Mozambique's 2006 contract for Area 1",
    royalty: [[Infinity, 0.02]], costLimit: 0.65, limitAfterRoyalty: true, ratio: [[1, 0.10], [2, 0.20], [3, 0.30], [4, 0.50], [Infinity, 0.60]],
    tax: { rate: 0.32, first: 0.24, firstYears: 8, base: "income", years: 4 }, stake: "Mozambique's state company also owns 15%, not counted here.",
    note: "The tax rates are those reported for Area 4; the Area 1 contract page gives none. Loan interest is left out.",
    sources: [["Area 1 contract, 2006", "https://resourcecontracts.org/contract/ocds-591adf-3014563630?lang=en"], ["CDD: tax rates and deductions", "https://cddmoz.org/wp-content/uploads/2026/08/WHAT-DOES-ROVUMA-GAS-ACTUALLY-BRING-TO-MOZAMBIQUE-2.pdf"]]
  }
};
const area4 = {
  match: "signed", label: "Mozambique's 2006 contract for Area 4",
  royalty: [[Infinity, 0.02]], costLimit: 0.75, limitAfterRoyalty: true, ratio: [[1, 0.15], [2, 0.25], [3, 0.35], [4, 0.45], [Infinity, 0.55]],
  tax: { rate: 0.32, first: 0.24, firstYears: 8, base: "income", years: 4 }, stake: "Mozambique's state company also owns 10%, not counted here.",
  note: "Each project is run on its own. In practice projects in one area can share costs, which delays the government's part. Loan interest is left out.",
  sources: [["Area 4 contract, 2006", "https://resourcecontracts.org/contract/ocds-591adf-2561344209?lang=en"], ["CDD: tax rates and deductions", "https://cddmoz.org/wp-content/uploads/2026/08/WHAT-DOES-ROVUMA-GAS-ACTUALLY-BRING-TO-MOZAMBIQUE-2.pdf"]]
};
TERMS.coral_north = area4;
TERMS.rovuma_lng = area4;
export const MATCH_TEXT = { signed: "Signed contract", older: "First contract, may have changed", "stand-in": "Stand-in terms, real ones secret" };
