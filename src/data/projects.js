// Africa's larger oil and LNG projects that are not yet at full output. Figures are the operators' or governments' own, as
// reported by the linked sources; null means nothing was published, and the page says so. Checked 28 December 2026.
// output: plateau, barrels a day (oil) or million tonnes a year (lng). recoverable: million barrels. capex: $ billion.
export const PROJECTS_CHECKED = "2026-12-28";
export const PROJECTS = [
  { id: "albert", name: "Lake Albert (Tilenga and Kingfisher)", country: "Uganda", basin: "albertine_ug", kind: "oil", stage: "Being built", start: 2027, output: 230000, recoverable: 1400, capex: 5.5, transport: 12.77,
    note: "Oil began entering the export pipeline on 20 December 2026. First commercial oil is expected by June 2027. The cost is the 2022 estimate for the two fields only and has probably risen. The pipeline is paid for through its tariff.",
    sources: [["TotalEnergies Uganda: output and barrels", "https://totalenergies.ug/projects/tilenga-project"], ["S&P Global: cost and tariff", "https://www.spglobal.com/energy/en/research-analytics/ugandas-lake-albert-development-a-brief-look-at-the-economics"], ["Energy News Network: timing", "https://energy-news-network.com/industry-news/eacop-pipeline-to-take-crude-by-december-as-first-oil-moves-to-2027/"]] },
  { id: "kaminho", name: "Kaminho (Cameia and Golfinho)", country: "Angola", basin: "kwanza", kind: "oil", stage: "Being built", start: 2028, output: 75000, recoverable: 400, capex: 6, transport: 0,
    note: "More than half built. Some reports now expect first oil in late 2027. The 400 million barrels is the minister's 2024 figure.",
    sources: [["Africa Oil+Gas Report: output and timing", "https://africaoilgasreport.com/2026/07/in-the-news/timeline-for-first-oil-from-kaminho-is-closer-than-originally-announced/"], ["Rio Times: barrels", "https://www.riotimesonline.com/angolas-ambitious-offshore-oil-plans-set-for-2028/"], ["Angola Oil & Gas: cost", "https://angolaoilandgas.com/news/kaminho-advances-final-dry-dock-before-sailing-angola-2027"]] },
  { id: "bonga_north", name: "Bonga North", country: "Nigeria", basin: "niger_delta", kind: "oil", stage: "Being built", start: 2029, output: 110000, recoverable: 300, capex: 5, transport: 0,
    note: "Tied back to the existing Bonga vessel. Shell says first oil by the end of the decade; 2029 is our reading. The 300 million includes some gas.",
    sources: [["Shell: output, barrels, timing", "https://www.shell.com/news-and-insights/newsroom/news-and-media-releases/2024/shell-invests-in-bonga-north-deep-water-project-nigeria.html"], ["BusinessDay: cost", "https://businessday.ng/news/article/shells-bonga-5bn-fid-sparks-hope-for-assets-sale/"]] },
  { id: "venus", name: "Venus, phase 1", country: "Namibia", basin: "orange_na", kind: "oil", stage: "Not approved", start: 2030, output: 150000, recoverable: 750, capex: null, transport: 0,
    note: "Engineering is finished, but TotalEnergies and Namibia had not agreed fiscal terms. No cost has been published.",
    sources: [["Offshore Magazine: output, barrels, timing", "https://www.offshore-mag.com/field-development/news/55398042/totalenergies-awaits-fiscal-accord-before-venus-fid-offshore-namibia"]] },
  { id: "bonga_sw", name: "Bonga South West", country: "Nigeria", basin: "niger_delta", kind: "oil", stage: "Not approved", start: null, output: 220000, recoverable: 820, capex: null, transport: 0,
    note: "Reported costs run from $8 billion to $20 billion, and the higher figure may include running costs, so none is used. No start date is published.",
    sources: [["Proshare: output and barrels", "https://proshare.co/articles/shell-exploring-us20bn-investment-to-develop-deepwater-oil-field"], ["Energy News Beat: $8 billion figure", "https://energynewsbeat.co/shell-and-totalenergies-boosting-oil-and-gas-output-in-nigeria-a-global-trend-with-financial-implications/"]] },
  { id: "baleine", name: "Baleine, phase 3", country: "Côte d'Ivoire", basin: "gulf_guinea", kind: "oil", stage: "Being built", start: null, output: 90000, recoverable: null, capex: null, transport: 0,
    note: "Approved in May 2026. Adds 90,000 barrels a day to today's 60,000. No cost, start date or barrel count was found, so it is listed but not modelled.",
    sources: [["Eni", "https://www.eni.com/content/dam/enicom/documents/press-release/migrated/2026-en/05/PR-Eni-Baleine.pdf"]] },
  { id: "coral_north", name: "Coral North", country: "Mozambique", basin: "rovuma_off", kind: "lng", stage: "Being built", start: 2028, output: 3.6, recoverable: null, capex: 7.2, transport: 0,
    note: "Floating plant, a near copy of Coral South, which is already producing. Hull launched in January 2026.",
    sources: [["FurtherAfrica: cost and size", "https://furtherafrica.com/2025/10/03/mozambiques-coral-north-lng-project-approved-at-7-2-billion/"], ["Eni: hull launch", "https://www.eni.com/en-IT/media/press-release/2026/01/eni-announces-hull-launch-coral-north-flng.html"]] },
  { id: "moz_lng", name: "Mozambique LNG", country: "Mozambique", basin: "rovuma_off", kind: "lng", stage: "Being built", start: 2029, output: 13.1, recoverable: null, capex: 24.5, transport: 0,
    note: "About 40% built in December 2026. Work restarted in January 2026 after a security halt of more than four years. The budget rose from about $20 billion.",
    sources: [["Discovery Alert: cost, size, timing", "https://discoveryalert.com/analysis/africa-lng-investment-hormuz-fid-projects-november-2026/"], ["Discovery Alert: 40% built", "https://discoveryalert.com/news/mozambique-lng-us-investors-december-2026/"]] },
  { id: "utm_flng", name: "UTM floating LNG", country: "Nigeria", basin: "niger_delta", kind: "lng", stage: "Approved", start: 2031, output: 1.5, recoverable: null, capex: 2.5, transport: 0, buysGas: true,
    note: "Approved on 22 December 2026. It buys its gas from the Yoho field at a price that is not published, so no price needed is worked out.",
    sources: [["African Energy Chamber: size", "https://africanenergychamber.africa-newsroom.com/press/utm-offshore-limiteds-25b-floating-liquefied-natural-gas-flng-final-investment-decision-signals-a-new-era-for-africanled-gas-development?lang=en"], ["ThisDay: cost and timing", "https://www.thisdaylive.com/2026/12/23/utm-flng-nnpc-take-fid-on-2-5-billion-first-floating-lng-project/"]] },
  { id: "rovuma_lng", name: "Rovuma LNG", country: "Mozambique", basin: "rovuma_off", kind: "lng", stage: "Not approved", start: 2031, output: 18.6, recoverable: null, capex: 28.5, transport: 0,
    note: "Reported cost is $27 to $30 billion; the middle is used. Sources give 2030 or 2031 for first LNG.",
    sources: [["Discovery Alert: cost and size", "https://discoveryalert.com/analysis/africa-lng-investment-hormuz-fid-projects-november-2026/"], ["Business Explainer: timing", "https://businessexplainer.co.za/deals/2026/09/17/explained-r117bn-gas-project/"]] },
  { id: "tz_lng", name: "Tanzania LNG", country: "Tanzania", basin: "tz_deep", kind: "lng", stage: "Not approved", start: null, output: 20, recoverable: null, capex: 42, transport: 0,
    note: "Legal agreements are still being finished. Approval may not come before 2028, and no start date is published.",
    sources: [["Newsbase: cost and status", "https://newsbase.com/story/tanzania-s-42bn-lng-project-enters-final-legal-stage-ahead-of-approvals-469648"], ["Papaverai: size", "https://papaverai.com/blog/tanzania-oil-gas-midstream-procurement-landscape/"]] }
];
