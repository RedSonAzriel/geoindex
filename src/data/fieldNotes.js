// Field Notes seed data. Entries are short summaries of widely reported Africa E&P events.
// Seed content for layout and testing: verify figures and dates against primary sources.

export var NOTE_CATEGORIES = ["All", "Discovery", "Development", "Corporate", "Infrastructure", "Policy"];

export var FIELD_NOTES = [
  {
    id: "fn-lokichar-first-oil",
    date: "2026-12-02",
    category: "Development",
    country: "Kenya",
    basin: "Lokichar Basin",
    title: "Kenya starts commercial oil production at South Lokichar",
    summary: "Gulf Energy began commercial output in Turkana on 2 December 2026, 14 years after the first discovery. The first trucks reached Mombasa on 5 December.",
    detail: "Phase one targets 20,000 barrels a day from the Ngamia and Amosing fields, moved by road. The first export cargo is expected in early 2027. Phase two aims for 50,000 barrels a day from the early 2030s, moved by rail. Parliament ratified the field plan and new contract terms in February 2026.",
    source: "Kenya Engineer, 8 December 2026; People Daily, 29 November 2026"
  },
  {
    id: "fn-somalia-turkiye",
    date: "2024-03",
    category: "Policy",
    country: "Somalia",
    basin: "Somali coastal basins",
    title: "Somalia and Turkiye agree hydrocarbon cooperation",
    summary: "A bilateral agreement opens the way for Turkish state-backed exploration offshore and onshore Somalia.",
    detail: "The deal covers seismic acquisition and future licensing with Turkiye's national oil company. It is seen as a test of whether Somalia's long-dormant acreage can attract new operators, with security and fiscal terms the main open questions.",
    source: "Government and operator statements"
  },
  {
    id: "fn-eacop-fid",
    date: "2022-02",
    category: "Infrastructure",
    country: "Tanzania",
    basin: "Cross-border (Uganda to Tanga)",
    title: "East African Crude Oil Pipeline reaches final investment decision",
    summary: "The heated export pipeline from Hoima in Uganda to the Tanzanian port of Tanga moves to construction.",
    detail: "At roughly 1,440 km, EACOP is among the longest heated crude pipelines in the world. It is the reference case for regional midstream projects, and a possible route for future Kenyan and South Sudanese volumes.",
    source: "Project sponsors"
  },
  {
    id: "fn-coral-sul",
    date: "2022-10",
    category: "Development",
    country: "Mozambique",
    basin: "Rovuma Basin (Offshore)",
    title: "Coral Sul FLNG starts production",
    summary: "Eni's floating LNG facility begins operating over the Coral field in Area 4, Mozambique's first deepwater LNG production.",
    detail: "The vessel has a nameplate capacity of about 3.4 Mtpa. It proved the floating route for Rovuma gas and set a template for the planned Coral Norte follow-on.",
    source: "Eni"
  },
  {
    id: "fn-mozlng-fm",
    date: "2021-04",
    category: "Development",
    country: "Mozambique",
    basin: "Rovuma Basin (Offshore)",
    title: "Mozambique LNG construction halted after security incident",
    summary: "TotalEnergies declares force majeure on the Area 1 onshore LNG project following an attack near Palma.",
    detail: "The event paused a project of well over 10 Mtpa and showed how onshore security risk in Cabo Delgado shapes the timing of the whole Rovuma buildout, including related onshore LNG plans.",
    source: "Operator announcement"
  },
  {
    id: "fn-eops",
    date: "2019-08",
    category: "Development",
    country: "Kenya",
    basin: "Lokichar Basin",
    title: "Kenya ships first crude under the Early Oil Pilot Scheme",
    summary: "Crude from the South Lokichar fields is trucked to Mombasa and exported in Kenya's first oil cargo.",
    detail: "The pilot was designed to test logistics and markets ahead of full field development. Trucking over long distances was costly, which kept the focus on a dedicated export pipeline.",
    source: "Government of Kenya and operator"
  },
  {
    id: "fn-tz-gas",
    date: "2018",
    category: "Discovery",
    country: "Tanzania",
    basin: "Offshore Tanzania",
    title: "Deepwater blocks hold an estimated 57 Tcf of gas in place",
    summary: "Cumulative discoveries in Blocks 1, 2 and 4 underpin a long-planned Tanzanian LNG project.",
    detail: "The resource base is comparable in scale to the Rovuma discoveries just to the south. Commercialisation has depended on host government agreements and fiscal terms, not on subsurface risk.",
    source: "Operator and regulator disclosures"
  },
  {
    id: "fn-kivu",
    date: "2015",
    category: "Infrastructure",
    country: "Rwanda",
    basin: "Lake Kivu",
    title: "Lake Kivu methane feeds the KivuWatt power plant",
    summary: "Gas extracted from dissolved methane in Lake Kivu supplies a power plant of roughly 26 MW.",
    detail: "Extraction also reduces the long-term risk from gas build-up in the lake. It is Rwanda's main hydrocarbon-related energy project, with further capacity under discussion.",
    source: "Project developer"
  },
  {
    id: "fn-ngamia",
    date: "2012-03",
    category: "Discovery",
    country: "Kenya",
    basin: "Lokichar Basin",
    title: "Ngamia-1 discovery opens Kenya's rift oil play",
    summary: "Tullow's well in Block 10BB finds oil pay in the Turkana region and starts a wave of rift exploration.",
    detail: "The discovery led to a series of follow-up finds in the South Lokichar basin and renewed interest in other East African rift basins, including the Anza Graben.",
    source: "Tullow Oil"
  },
  {
    id: "fn-windjammer",
    date: "2010-10",
    category: "Discovery",
    country: "Mozambique",
    basin: "Rovuma Basin (Offshore)",
    title: "Windjammer discovery launches the Rovuma gas rush",
    summary: "Anadarko's Windjammer well in Offshore Area 1 follows its Prosperidade find and confirms a giant gas province.",
    detail: "Combined discoveries in Areas 1 and 4 exceed 100 Tcf of gas in place and reshaped the global LNG supply outlook for the following decade.",
    source: "Operator announcements"
  },
  {
    id: "fn-ogaden",
    date: "2020",
    category: "Development",
    country: "Ethiopia",
    basin: "Ogaden Basin",
    title: "Ogaden Basin gas remains Ethiopia's main hydrocarbon prospect",
    summary: "The Calub and Hilala gas fields anchor plans for domestic supply and an export pipeline route toward Djibouti.",
    detail: "Development has been slowed by security, logistics and financing constraints. The Ogaden is the most mature of Ethiopia's frontier-to-appraisal basins, which makes it the likeliest place for the next step in the country's upstream sector.",
    source: "Government and operator reporting"
  }
];
