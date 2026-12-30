// Continent-wide infrastructure for development-readiness screening.
// ALL COORDINATES ARE APPROXIMATE and pipeline, power and road routes are SCHEMATIC polylines.
// Status values reflect general knowledge and may be out of date. Verify before relying on them.

export var INFRA_LAYERS = [
  { id: "ports", label: "Ports", color: "#60a5fa" },
  { id: "airports", label: "Airports", color: "#e2e8f0" },
  { id: "pipelines", label: "Pipelines", color: "#fbbf24" },
  { id: "power", label: "Power lines", color: "#f472b6" },
  { id: "roads", label: "Road corridors", color: "#34d399" },
  { id: "dams", label: "Dams and hydropower", color: "#22d3ee" } // points come from public/dams.json and never count in the readiness score
];

export var INFRA = {
  ports: [
    { name: "Mombasa", country: "Kenya", pos: [-4.05, 39.67] },
    { name: "Lamu", country: "Kenya", pos: [-2.27, 40.90] },
    { name: "Kisumu", country: "Kenya", pos: [-0.10, 34.75] },
    { name: "Dar es Salaam", country: "Tanzania", pos: [-6.82, 39.29] },
    { name: "Tanga", country: "Tanzania", pos: [-5.07, 39.10] },
    { name: "Mtwara", country: "Tanzania", pos: [-10.27, 40.18] },
    { name: "Pemba", country: "Mozambique", pos: [-12.97, 40.52] },
    { name: "Nacala", country: "Mozambique", pos: [-14.54, 40.69] },
    { name: "Beira", country: "Mozambique", pos: [-19.83, 34.84] },
    { name: "Maputo", country: "Mozambique", pos: [-25.97, 32.57] },
    { name: "Afungi (LNG site)", country: "Mozambique", pos: [-10.80, 40.50] },
    { name: "Berbera", country: "Somalia", pos: [10.44, 45.01] },
    { name: "Mogadishu", country: "Somalia", pos: [2.03, 45.34] },
    { name: "Bosaso", country: "Somalia", pos: [11.28, 49.18] },
    { name: "Kismayo", country: "Somalia", pos: [-0.36, 42.55] },
    { name: "Djibouti (serves Ethiopia)", country: "Djibouti", pos: [11.59, 43.15] },
    { name: "Massawa", country: "Eritrea", pos: [15.61, 39.45] },
    { name: "Assab", country: "Eritrea", pos: [13.01, 42.74] },
    { name: "Walvis Bay", country: "Namibia", pos: [-22.95, 14.50] },
    { name: "Luderitz", country: "Namibia", pos: [-26.65, 15.16] },
    { name: "Saldanha Bay", country: "South Africa", pos: [-33.03, 17.95] },
    { name: "Cape Town", country: "South Africa", pos: [-33.91, 18.43] },
    { name: "Mossel Bay", country: "South Africa", pos: [-34.18, 22.14] },
    { name: "Ngqura (Coega)", country: "South Africa", pos: [-33.80, 25.68] },
    { name: "Durban", country: "South Africa", pos: [-29.87, 31.03] },
    { name: "Richards Bay", country: "South Africa", pos: [-28.80, 32.08] },
    { name: "Toamasina", country: "Madagascar", pos: [-18.15, 49.42] },
    { name: "Toliara", country: "Madagascar", pos: [-23.35, 43.67] },
    { name: "Mahajanga", country: "Madagascar", pos: [-15.72, 46.31] },
    { name: "Alexandria (El Dekheila)", country: "Egypt", pos: [31.14, 29.8] },
    { name: "Port Said", country: "Egypt", pos: [31.25, 32.3] },
    { name: "Damietta (LNG)", country: "Egypt", pos: [31.47, 31.76] },
    { name: "Idku (LNG)", country: "Egypt", pos: [31.36, 30.33] },
    { name: "Ain Sukhna", country: "Egypt", pos: [29.65, 32.36] },
    { name: "Tripoli", country: "Libya", pos: [32.91, 13.19] },
    { name: "Es Sider", country: "Libya", pos: [30.63, 18.35] },
    { name: "Marsa el Brega", country: "Libya", pos: [30.41, 19.58] },
    { name: "Tobruk (Marsa el Hariga)", country: "Libya", pos: [32.07, 24.0] },
    { name: "Mellitah", country: "Libya", pos: [32.86, 12.23] },
    { name: "Tunis (Rades)", country: "Tunisia", pos: [36.8, 10.27] },
    { name: "La Skhira", country: "Tunisia", pos: [34.3, 10.1] },
    { name: "Arzew (LNG)", country: "Algeria", pos: [35.82, -0.26] },
    { name: "Skikda (LNG)", country: "Algeria", pos: [36.89, 6.94] },
    { name: "Algiers", country: "Algeria", pos: [36.77, 3.07] },
    { name: "Tanger Med", country: "Morocco", pos: [35.89, -5.5] },
    { name: "Mohammedia", country: "Morocco", pos: [33.71, -7.39] },
    { name: "Agadir", country: "Morocco", pos: [30.42, -9.63] },
    { name: "Nouakchott", country: "Mauritania", pos: [17.99, -16.03] },
    { name: "Nouadhibou", country: "Mauritania", pos: [20.91, -17.05] },
    { name: "Dakar", country: "Senegal", pos: [14.68, -17.43] },
    { name: "Banjul", country: "Gambia", pos: [13.45, -16.57] },
    { name: "Bissau", country: "Guinea-Bissau", pos: [11.86, -15.58] },
    { name: "Conakry", country: "Guinea", pos: [9.52, -13.72] },
    { name: "Freetown", country: "Sierra Leone", pos: [8.49, -13.23] },
    { name: "Monrovia", country: "Liberia", pos: [6.35, -10.8] },
    { name: "San Pedro", country: "Côte d'Ivoire", pos: [4.74, -6.62] },
    { name: "Abidjan", country: "Côte d'Ivoire", pos: [5.28, -4.01] },
    { name: "Takoradi", country: "Ghana", pos: [4.89, -1.74] },
    { name: "Tema", country: "Ghana", pos: [5.63, 0.02] },
    { name: "Lome", country: "Togo", pos: [6.13, 1.28] },
    { name: "Cotonou", country: "Benin", pos: [6.35, 2.43] },
    { name: "Lagos (Apapa and Lekki)", country: "Nigeria", pos: [6.44, 3.36] },
    { name: "Bonny (LNG)", country: "Nigeria", pos: [4.42, 7.16] },
    { name: "Onne", country: "Nigeria", pos: [4.7, 7.15] },
    { name: "Douala", country: "Cameroon", pos: [4.05, 9.69] },
    { name: "Kribi", country: "Cameroon", pos: [2.74, 9.86] },
    { name: "Malabo (Punta Europa LNG)", country: "Equatorial Guinea", pos: [3.77, 8.71] },
    { name: "Bata", country: "Equatorial Guinea", pos: [1.82, 9.74] },
    { name: "Libreville (Owendo)", country: "Gabon", pos: [0.29, 9.5] },
    { name: "Port-Gentil", country: "Gabon", pos: [-0.71, 8.78] },
    { name: "Pointe-Noire", country: "Republic of the Congo", pos: [-4.78, 11.83] },
    { name: "Matadi", country: "DR Congo", pos: [-5.82, 13.45] },
    { name: "Soyo (Angola LNG)", country: "Angola", pos: [-6.12, 12.34] },
    { name: "Luanda", country: "Angola", pos: [-8.79, 13.24] },
    { name: "Lobito", country: "Angola", pos: [-12.35, 13.55] },
    { name: "Namibe", country: "Angola", pos: [-15.19, 12.15] },
    { name: "Port Sudan", country: "Sudan", pos: [19.62, 37.22] },
    { name: "Victoria (Mahe)", country: "Seychelles", pos: [-4.62, 55.46] }
  ],
  airports: [
    { name: "Nairobi (JKIA)", country: "Kenya", pos: [-1.32, 36.93] },
    { name: "Mombasa (Moi)", country: "Kenya", pos: [-4.03, 39.59] },
    { name: "Lodwar", country: "Kenya", pos: [3.12, 35.61] },
    { name: "Lamu (Manda)", country: "Kenya", pos: [-2.25, 40.91] },
    { name: "Dar es Salaam (Nyerere)", country: "Tanzania", pos: [-6.88, 39.20] },
    { name: "Kilimanjaro", country: "Tanzania", pos: [-3.43, 37.07] },
    { name: "Mtwara", country: "Tanzania", pos: [-10.34, 40.18] },
    { name: "Pemba", country: "Mozambique", pos: [-12.99, 40.52] },
    { name: "Maputo", country: "Mozambique", pos: [-25.92, 32.57] },
    { name: "Beira", country: "Mozambique", pos: [-19.80, 34.91] },
    { name: "Addis Ababa (Bole)", country: "Ethiopia", pos: [8.98, 38.80] },
    { name: "Mogadishu (Aden Adde)", country: "Somalia", pos: [2.01, 45.31] },
    { name: "Hargeisa", country: "Somalia", pos: [9.52, 44.09] },
    { name: "Kigali", country: "Rwanda", pos: [-1.97, 30.14] },
    { name: "Asmara", country: "Eritrea", pos: [15.29, 38.91] },
    { name: "Windhoek (Hosea Kutako)", country: "Namibia", pos: [-22.48, 17.47] },
    { name: "Walvis Bay", country: "Namibia", pos: [-22.98, 14.65] },
    { name: "Rundu", country: "Namibia", pos: [-17.96, 19.72] },
    { name: "Cape Town", country: "South Africa", pos: [-33.97, 18.60] },
    { name: "George", country: "South Africa", pos: [-34.00, 22.38] },
    { name: "Johannesburg (O. R. Tambo)", country: "South Africa", pos: [-26.13, 28.24] },
    { name: "Durban (King Shaka)", country: "South Africa", pos: [-29.61, 31.12] },
    { name: "Gaborone", country: "Botswana", pos: [-24.56, 25.92] },
    { name: "Maun", country: "Botswana", pos: [-19.97, 23.43] },
    { name: "Harare", country: "Zimbabwe", pos: [-17.93, 31.09] },
    { name: "Antananarivo (Ivato)", country: "Madagascar", pos: [-18.80, 47.48] },
    { name: "Cairo", country: "Egypt", pos: [30.12, 31.41] },
    { name: "Alexandria (Borg El Arab)", country: "Egypt", pos: [30.92, 29.7] },
    { name: "Hurghada", country: "Egypt", pos: [27.18, 33.8] },
    { name: "Tripoli (Mitiga)", country: "Libya", pos: [32.89, 13.28] },
    { name: "Benghazi (Benina)", country: "Libya", pos: [32.1, 20.27] },
    { name: "Sabha", country: "Libya", pos: [26.99, 14.47] },
    { name: "Kufra", country: "Libya", pos: [24.18, 23.31] },
    { name: "Tunis-Carthage", country: "Tunisia", pos: [36.85, 10.23] },
    { name: "Algiers", country: "Algeria", pos: [36.69, 3.22] },
    { name: "Hassi Messaoud", country: "Algeria", pos: [31.67, 6.14] },
    { name: "In Amenas", country: "Algeria", pos: [28.05, 9.64] },
    { name: "Adrar", country: "Algeria", pos: [27.84, -0.19] },
    { name: "Tindouf", country: "Algeria", pos: [27.7, -8.17] },
    { name: "Casablanca (Mohammed V)", country: "Morocco", pos: [33.37, -7.59] },
    { name: "Agadir (Al Massira)", country: "Morocco", pos: [30.33, -9.41] },
    { name: "Nouakchott", country: "Mauritania", pos: [18.31, -15.97] },
    { name: "Dakar (Blaise Diagne)", country: "Senegal", pos: [14.67, -17.07] },
    { name: "Bamako", country: "Mali", pos: [12.53, -7.95] },
    { name: "Conakry", country: "Guinea", pos: [9.58, -13.61] },
    { name: "Freetown (Lungi)", country: "Sierra Leone", pos: [8.62, -13.2] },
    { name: "Monrovia (Roberts)", country: "Liberia", pos: [6.23, -10.36] },
    { name: "Abidjan", country: "Côte d'Ivoire", pos: [5.26, -3.93] },
    { name: "Accra (Kotoka)", country: "Ghana", pos: [5.61, -0.17] },
    { name: "Tamale", country: "Ghana", pos: [9.56, -0.86] },
    { name: "Ouagadougou", country: "Burkina Faso", pos: [12.35, -1.51] },
    { name: "Cotonou", country: "Benin", pos: [6.36, 2.38] },
    { name: "Lagos", country: "Nigeria", pos: [6.58, 3.32] },
    { name: "Port Harcourt", country: "Nigeria", pos: [5.02, 6.95] },
    { name: "Abuja", country: "Nigeria", pos: [9.01, 7.26] },
    { name: "Maiduguri", country: "Nigeria", pos: [11.86, 13.08] },
    { name: "Niamey", country: "Niger", pos: [13.48, 2.18] },
    { name: "Agadez", country: "Niger", pos: [16.97, 7.99] },
    { name: "N'Djamena", country: "Chad", pos: [12.13, 15.03] },
    { name: "Moundou", country: "Chad", pos: [8.62, 16.07] },
    { name: "Bangui", country: "Central African Republic", pos: [4.4, 18.52] },
    { name: "Douala", country: "Cameroon", pos: [4.01, 9.72] },
    { name: "Malabo", country: "Equatorial Guinea", pos: [3.76, 8.71] },
    { name: "Libreville", country: "Gabon", pos: [0.46, 9.41] },
    { name: "Port-Gentil", country: "Gabon", pos: [-0.71, 8.75] },
    { name: "Pointe-Noire", country: "Republic of the Congo", pos: [-4.82, 11.89] },
    { name: "Kinshasa (N'djili)", country: "DR Congo", pos: [-4.39, 15.44] },
    { name: "Kisangani (Bangoka)", country: "DR Congo", pos: [0.48, 25.34] },
    { name: "Luanda", country: "Angola", pos: [-8.86, 13.23] },
    { name: "Catumbela (Lobito)", country: "Angola", pos: [-12.48, 13.49] },
    { name: "Lubango", country: "Angola", pos: [-14.92, 13.58] },
    { name: "Khartoum", country: "Sudan", pos: [15.59, 32.55] },
    { name: "Port Sudan", country: "Sudan", pos: [19.43, 37.23] },
    { name: "Juba", country: "South Sudan", pos: [4.87, 31.6] },
    { name: "Paloich", country: "South Sudan", pos: [10.53, 32.5] },
    { name: "Entebbe", country: "Uganda", pos: [0.04, 32.44] },
    { name: "Hoima (Kabalega)", country: "Uganda", pos: [1.55, 31.1] },
    { name: "Kigoma", country: "Tanzania", pos: [-4.89, 29.67] },
    { name: "Bujumbura", country: "Burundi", pos: [-3.32, 29.32] },
    { name: "Lusaka", country: "Zambia", pos: [-15.33, 28.45] },
    { name: "Lilongwe", country: "Malawi", pos: [-13.79, 33.78] },
    { name: "Mzuzu", country: "Malawi", pos: [-11.44, 34.01] },
    { name: "Mahe", country: "Seychelles", pos: [-4.67, 55.52] }
  ],
  pipelines: [
    { name: "EACOP (Hoima to Tanga)", status: "Commissioning", pts: [[1.43, 31.35], [0.0, 31.6], [-1.5, 31.9], [-3.2, 33.2], [-4.8, 35.0], [-5.0, 37.0], [-5.07, 39.10]] },
    { name: "Lokichar to Lamu crude (LAPSSET)", status: "Planned", pts: [[2.38, 35.64], [0.35, 37.58], [-0.45, 39.65], [-2.27, 40.90]] },
    { name: "Mombasa to Kisumu products (KPC)", status: "Operating", pts: [[-4.05, 39.67], [-2.5, 38.0], [-1.29, 36.82], [0.52, 35.27], [-0.10, 34.75]] },
    { name: "Mtwara to Dar es Salaam gas", status: "Operating", pts: [[-10.27, 40.18], [-8.5, 39.6], [-6.82, 39.29]] },
    { name: "Songo Songo to Dar es Salaam gas", status: "Operating", pts: [[-8.5, 39.5], [-6.82, 39.29]] },
    { name: "Calub to Djibouti gas", status: "Proposed", pts: [[6.9, 44.0], [9.6, 42.0], [11.59, 43.15]] },
    { name: "Temane to Secunda gas (ROMPCO)", status: "Operating", pts: [[-21.9, 35.1], [-23.5, 32.5], [-25.0, 30.5], [-26.5, 29.2]] },
    { name: "Tazama (Dar es Salaam to Ndola)", status: "Operating", pts: [[-6.82, 39.29], [-8.0, 36.0], [-9.0, 33.5], [-12.97, 28.64]] },
    { name: "Lily gas pipeline (Durban to Gauteng)", status: "Operating", pts: [[-29.87, 31.03], [-28.6, 30.4], [-27.4, 29.6], [-26.3, 28.4]] },
    { name: "Durban to Gauteng products (NMPP)", status: "Operating", pts: [[-29.87, 31.03], [-29.0, 30.2], [-27.6, 29.3], [-26.2, 28.2]] },
    { name: "Beira to Feruka products", status: "Operating", pts: [[-19.83, 34.84], [-19.3, 33.6], [-18.97, 32.67]] },
    { name: "Offshore gas to Mossel Bay GTL", status: "Idle", pts: [[-34.75, 22.15], [-34.45, 22.12], [-34.18, 22.14]] },
    { name: "Kudu gas to power (Oranjemund)", status: "Proposed", pts: [[-28.55, 14.95], [-28.55, 16.43]] },
    { name: "Trans-Mediterranean gas (Hassi R'Mel to Sicily)", status: "Operating", pts: [[32.93, 3.27], [34.0, 7.0], [35.0, 8.5], [37.05, 11.05], [37.65, 12.6]] },
    { name: "Medgaz (Hassi R'Mel to Almeria)", status: "Operating", pts: [[32.93, 3.27], [35.3, -1.4], [36.84, -2.46]] },
    { name: "Maghreb-Europe gas (Morocco section reversed)", status: "Operating", pts: [[32.93, 3.27], [34.4, -2.0], [34.2, -5.0], [35.9, -5.5]] },
    { name: "In Salah to Hassi R'Mel gas", status: "Operating", pts: [[27.2, 2.5], [32.93, 3.27]] },
    { name: "Reggane to Hassi R'Mel gas (GR5)", status: "Operating", pts: [[26.7, -0.2], [29.2, 0.2], [32.93, 3.27]] },
    { name: "In Amenas to Hassi R'Mel (GR1/GR2)", status: "Operating", pts: [[28.05, 9.6], [30.5, 7.5], [32.93, 3.27]] },
    { name: "Hassi Messaoud to Arzew oil", status: "Operating", pts: [[31.67, 6.07], [33.8, 2.9], [35.82, -0.26]] },
    { name: "In Amenas to La Skhira oil", status: "Operating", pts: [[28.05, 9.6], [31.0, 9.7], [34.3, 10.1]] },
    { name: "Greenstream (Mellitah to Gela)", status: "Operating", pts: [[32.86, 12.23], [35.0, 13.4], [37.06, 14.25]] },
    { name: "Sharara to Zawiya oil", status: "Operating", pts: [[26.57, 12.2], [30.0, 12.2], [32.79, 12.7]] },
    { name: "Sarir to Tobruk oil", status: "Operating", pts: [[27.6, 22.5], [30.0, 23.4], [32.07, 24.0]] },
    { name: "Waha fields to Es Sider oil", status: "Operating", pts: [[28.3, 19.6], [30.63, 18.35]] },
    { name: "Sumed (Ain Sukhna to Sidi Kerir)", status: "Operating", pts: [[29.65, 32.36], [29.8, 31.2], [31.1, 29.62]] },
    { name: "Arab Gas Pipeline (Arish to Aqaba)", status: "Operating", pts: [[31.1, 33.8], [29.53, 35.0]] },
    { name: "Western Desert gas to Alexandria", status: "Operating", pts: [[30.1, 26.9], [30.95, 29.5]] },
    { name: "Greater Nile oil (Unity and Heglig to Port Sudan)", status: "Operating", pts: [[9.5, 29.7], [12.0, 29.6], [15.6, 32.5], [19.62, 37.22]] },
    { name: "Petrodar oil (Palogue to Port Sudan)", status: "Operating", pts: [[10.45, 32.5], [13.2, 32.7], [15.6, 32.8], [19.62, 37.22]] },
    { name: "Chad to Cameroon oil (Doba to Kribi)", status: "Operating", pts: [[8.45, 16.9], [6.5, 14.3], [4.5, 12.0], [2.94, 9.91]] },
    { name: "Niger to Benin oil (Agadem to Seme)", status: "Operating", pts: [[16.2, 13.3], [13.7, 9.0], [12.0, 3.4], [6.37, 2.7]] },
    { name: "West African Gas Pipeline", status: "Operating", pts: [[6.41, 2.9], [6.1, 1.3], [5.6, 0.1], [4.89, -1.74]] },
    { name: "Escravos to Lagos gas (ELPS)", status: "Operating", pts: [[5.6, 5.2], [6.6, 4.3], [6.6, 3.4]] },
    { name: "OB3 gas (Obiafu to Oben)", status: "Operating", pts: [[5.4, 6.6], [6.0, 5.9]] },
    { name: "AKK gas (Ajaokuta to Kano)", status: "Partly operating", pts: [[7.55, 6.65], [9.05, 7.4], [10.5, 7.4], [12.0, 8.5]] },
    { name: "Trans-Saharan gas", status: "Planned", pts: [[12.0, 8.5], [16.97, 7.99], [22.8, 5.5], [32.93, 3.27]] },
    { name: "Greater Tortue Ahmeyim offshore gas", status: "Operating", pts: [[16.0, -17.9], [16.05, -16.7]] },
    { name: "Angola offshore gas to Soyo LNG", status: "Operating", pts: [[-7.6, 11.7], [-6.12, 12.34]] },
    { name: "Rabi to Cap Lopez oil", status: "Operating", pts: [[-1.95, 9.9], [-0.63, 8.71]] },
    { name: "Atuabo gas (Jubilee to Aboadze)", status: "Operating", pts: [[4.6, -2.9], [4.97, -2.5], [4.97, -1.66]] }
  ],
  power: [
    { name: "Ethiopia to Kenya HVDC", status: "Operating", pts: [[6.85, 37.75], [3.52, 39.05], [0.35, 37.58], [-1.07, 36.35]] },
    { name: "Isinya to Arusha 400 kV", status: "Operating", pts: [[-1.9, 36.85], [-3.37, 36.68]] },
    { name: "Tanzania backbone 400 kV", status: "Operating", pts: [[-7.77, 35.7], [-6.17, 35.74], [-4.8, 34.75], [-3.66, 33.42]] },
    { name: "Cahora Bassa to Apollo HVDC", status: "Operating", pts: [[-15.6, 32.7], [-17.8, 31.0], [-22.2, 30.0], [-26.0, 28.2]] },
    { name: "GERD to Holeta 500 kV", status: "Operating", pts: [[11.21, 35.09], [10.2, 36.8], [9.06, 38.5]] },
    { name: "Tororo to Lessos 220 kV", status: "Operating", pts: [[0.69, 34.18], [0.1, 35.2]] },
    { name: "Lake Turkana wind to Suswa 220 kV", status: "Operating", pts: [[2.75, 36.72], [0.5, 36.5], [-1.07, 36.35]] },
    { name: "Tanzania to Zambia (TAZA) 330 kV", status: "Operating", pts: [[-8.9, 33.46], [-10.2, 31.2]] },
    { name: "Ethiopia to Djibouti 230 kV", status: "Operating", pts: [[9.6, 41.86], [11.59, 43.15]] },
    { name: "Ethiopia to Sudan 230 kV", status: "Operating", pts: [[11.6, 37.4], [12.95, 36.2], [14.03, 35.4]] },
    { name: "Caprivi Link HVDC (Zambezi to Gerus)", status: "Operating", pts: [[-17.5, 24.25], [-17.9, 21.5], [-18.6, 19.0], [-20.2, 16.9]] },
    { name: "Namibia to South Africa 400 kV", status: "Operating", pts: [[-22.6, 17.1], [-25.5, 18.0], [-28.5, 19.7], [-29.6, 20.6]] },
    { name: "Zimbabwe to Botswana to South Africa 400 kV", status: "Operating", pts: [[-20.15, 28.6], [-21.2, 27.5], [-22.5, 27.2], [-23.7, 27.6]] },
    { name: "Aswan to Cairo 500 kV", status: "Operating", pts: [[23.97, 32.88], [26.1, 32.2], [28.1, 30.7], [30.0, 31.2]] },
    { name: "Egypt to Libya 220 kV", status: "Operating", pts: [[31.2, 29.8], [31.5, 25.8], [32.07, 24.0]] },
    { name: "Libya coastal grid", status: "Operating", pts: [[32.07, 24.0], [32.1, 20.1], [30.4, 19.6], [31.2, 16.6], [32.4, 15.1], [32.9, 13.2]] },
    { name: "Algeria northern 400 kV", status: "Operating", pts: [[34.9, -1.3], [36.2, 2.7], [36.4, 6.6], [36.6, 8.2]] },
    { name: "Algeria Hassi Messaoud to Hassi R'Mel 400 kV", status: "Operating", pts: [[31.67, 6.07], [32.93, 3.27], [36.2, 2.7]] },
    { name: "Adrar to In Salah grid", status: "Operating", pts: [[27.87, -0.28], [26.7, 0.2], [27.2, 2.5]] },
    { name: "Morocco 400 kV backbone", status: "Operating", pts: [[35.8, -5.6], [33.6, -7.5], [31.6, -8.0], [30.4, -9.5]] },
    { name: "Manantali to Dakar 225 kV", status: "Operating", pts: [[13.2, -10.43], [14.8, -12.3], [14.8, -17.2]] },
    { name: "OMVG loop 225 kV", status: "Operating", pts: [[14.1, -16.1], [13.0, -13.5], [11.3, -12.3], [9.9, -13.2]] },
    { name: "CLSG 225 kV (Cote d'Ivoire to Guinea)", status: "Operating", pts: [[7.4, -7.6], [6.5, -10.6], [8.0, -11.7], [9.0, -12.0]] },
    { name: "West Africa coastal 330 kV", status: "Operating", pts: [[5.35, -4.0], [4.95, -1.7], [5.7, 0.0], [6.3, 1.8], [6.6, 3.3]] },
    { name: "Akosombo to Tamale 330 kV", status: "Operating", pts: [[6.3, 0.06], [6.7, -1.6], [9.4, -0.85], [10.8, -0.9]] },
    { name: "Nigeria 330 kV north to south", status: "Operating", pts: [[4.8, 7.0], [6.5, 7.5], [9.0, 7.4], [10.5, 7.4], [12.0, 8.5]] },
    { name: "Kainji to Niamey 132 kV", status: "Operating", pts: [[9.86, 4.6], [12.4, 4.2], [13.5, 2.1]] },
    { name: "Cameroon southern grid 225 kV", status: "Operating", pts: [[2.9, 9.9], [3.9, 10.1], [4.05, 9.7], [5.5, 10.4]] },
    { name: "Inga to Kolwezi HVDC", status: "Operating", pts: [[-5.52, 13.62], [-5.9, 19.0], [-7.5, 23.0], [-10.7, 25.5]] },
    { name: "Inga to Kinshasa 220 kV", status: "Operating", pts: [[-5.52, 13.62], [-4.4, 15.3]] },
    { name: "Inga to Pointe-Noire 220 kV", status: "Operating", pts: [[-5.52, 13.62], [-4.78, 11.86]] },
    { name: "Angola north to central 400 kV", status: "Operating", pts: [[-6.1, 12.4], [-8.9, 13.3], [-9.8, 15.4], [-12.7, 15.7]] },
    { name: "Gabon Libreville network", status: "Operating", pts: [[0.4, 9.5], [0.1, 10.6]] },
    { name: "Uganda 400 kV Karuma to Kawanda", status: "Operating", pts: [[2.25, 32.25], [0.4, 32.5]] },
    { name: "Merowe to Khartoum 500 kV", status: "Operating", pts: [[18.67, 32.05], [15.6, 32.5]] },
    { name: "Merowe to Port Sudan 220 kV", status: "Operating", pts: [[18.67, 32.05], [17.7, 33.98], [19.6, 37.2]] },
    { name: "Roseires to Khartoum 220 kV", status: "Operating", pts: [[11.8, 34.4], [13.5, 33.6], [15.6, 32.5]] }
  ],
  roads: [
    { name: "Northern Corridor (Mombasa to Malaba)", status: "Operating", pts: [[-4.05, 39.67], [-1.29, 36.82], [0.52, 35.27], [0.63, 34.28]] },
    { name: "Central Corridor (Dar to Mwanza)", status: "Operating", pts: [[-6.82, 39.29], [-6.82, 37.66], [-6.17, 35.74], [-3.66, 33.42], [-2.52, 32.9]] },
    { name: "Tanga to Arusha", status: "Operating", pts: [[-5.07, 39.10], [-5.15, 38.45], [-3.35, 37.34], [-3.37, 36.68]] },
    { name: "LAPSSET (Lamu to Lodwar)", status: "Partly built", pts: [[-2.27, 40.90], [-0.45, 39.65], [0.35, 37.58], [1.1, 36.7], [2.38, 35.64], [3.12, 35.6]] },
    { name: "Beira Corridor", status: "Operating", pts: [[-19.83, 34.84], [-19.1, 33.5], [-18.97, 32.67]] },
    { name: "Nacala Corridor", status: "Operating", pts: [[-14.54, 40.69], [-15.12, 39.27], [-14.8, 36.54]] },
    { name: "Pemba to Palma", status: "Operating", pts: [[-12.97, 40.52], [-12.26, 40.12], [-11.35, 40.35], [-10.78, 40.47]] },
    { name: "Djibouti to Addis Ababa", status: "Operating", pts: [[11.59, 43.15], [9.6, 41.86], [8.99, 40.17], [9.03, 38.74]] },
    { name: "Trans-Kalahari Corridor", status: "Operating", pts: [[-22.95, 14.50], [-22.57, 17.08], [-22.4, 20.0], [-24.65, 25.91], [-25.75, 28.19]] },
    { name: "Trans-Caprivi Corridor", status: "Operating", pts: [[-22.95, 14.50], [-19.6, 17.0], [-17.92, 19.77], [-17.5, 24.27]] },
    { name: "Maputo Corridor", status: "Operating", pts: [[-25.97, 32.57], [-25.47, 30.97], [-26.2, 28.04]] },
    { name: "N2 coastal (Cape Town to Durban)", status: "Operating", pts: [[-33.92, 18.42], [-34.18, 22.14], [-33.96, 25.6], [-32.98, 27.87], [-29.86, 31.0]] },
    { name: "RN7 (Antananarivo to Toliara)", status: "Operating", pts: [[-18.88, 47.51], [-21.45, 47.08], [-23.35, 43.67]] },
    { name: "Cairo to Alexandria and west coast", status: "Operating", pts: [[30.05, 31.24], [31.2, 29.9], [31.35, 27.2], [31.6, 25.1]] },
    { name: "Nile Valley (Cairo to Aswan)", status: "Operating", pts: [[30.05, 31.24], [27.2, 31.2], [25.7, 32.6], [24.1, 32.9]] },
    { name: "Libya coastal highway", status: "Operating", pts: [[31.6, 25.1], [32.1, 20.1], [30.4, 19.6], [31.2, 16.6], [32.9, 13.2], [33.1, 11.5]] },
    { name: "Trans-Maghreb (Tunis to Agadir)", status: "Operating", pts: [[36.8, 10.2], [36.4, 6.6], [36.7, 3.1], [35.7, -0.6], [34.0, -5.0], [33.6, -7.6], [30.4, -9.6]] },
    { name: "Trans-Sahara (Algiers to Lagos)", status: "Partly built", pts: [[36.7, 3.1], [32.5, 3.7], [27.2, 2.5], [22.8, 5.5], [17.0, 8.0], [12.0, 8.5], [7.4, 3.9], [6.5, 3.4]] },
    { name: "Hassi Messaoud to In Amenas", status: "Operating", pts: [[31.67, 6.07], [28.05, 9.6]] },
    { name: "Adrar to Reggane", status: "Operating", pts: [[29.3, 0.2], [27.87, -0.28], [26.7, 0.2]] },
    { name: "Tripoli to Sabha", status: "Operating", pts: [[32.9, 13.2], [29.1, 15.9], [27.0, 14.4]] },
    { name: "Atlantic coastal (Agadir to Dakar)", status: "Operating", pts: [[30.4, -9.6], [27.9, -12.9], [20.9, -17.0], [18.1, -16.0], [16.0, -16.5], [14.7, -17.4]] },
    { name: "Dakar to Bamako", status: "Operating", pts: [[14.7, -17.4], [13.8, -13.7], [12.6, -8.0]] },
    { name: "Abidjan to Lagos corridor", status: "Operating", pts: [[5.3, -4.0], [4.9, -1.8], [5.6, -0.2], [6.1, 1.2], [6.4, 2.4], [6.5, 3.4]] },
    { name: "Tema to Ouagadougou", status: "Operating", pts: [[5.6, 0.0], [6.7, -1.6], [9.4, -0.85], [12.4, -1.5]] },
    { name: "Cotonou to Niamey", status: "Operating", pts: [[6.4, 2.4], [9.3, 2.6], [12.0, 3.3], [13.5, 2.1]] },
    { name: "Niamey to Diffa", status: "Operating", pts: [[13.5, 2.1], [13.8, 5.3], [13.5, 7.1], [13.8, 9.0], [13.3, 12.6]] },
    { name: "Lagos to Port Harcourt", status: "Operating", pts: [[6.5, 3.4], [6.3, 5.6], [4.8, 7.0]] },
    { name: "Port Harcourt to Maiduguri", status: "Operating", pts: [[4.8, 7.0], [6.4, 7.5], [9.9, 8.9], [10.3, 9.8], [11.8, 13.1]] },
    { name: "Douala to N'Djamena", status: "Operating", pts: [[4.05, 9.7], [3.9, 11.5], [7.3, 13.6], [10.6, 14.3], [12.1, 15.0]] },
    { name: "Douala to Bangui", status: "Operating", pts: [[4.05, 9.7], [3.9, 11.5], [5.9, 14.5], [4.4, 18.5]] },
    { name: "Pointe-Noire to Brazzaville", status: "Operating", pts: [[-4.8, 11.9], [-4.2, 13.3], [-4.3, 15.3]] },
    { name: "Libreville to Franceville", status: "Operating", pts: [[0.4, 9.5], [-0.7, 10.2], [-0.8, 12.7], [-1.6, 13.6]] },
    { name: "Matadi to Kinshasa", status: "Operating", pts: [[-5.8, 13.45], [-5.3, 14.9], [-4.4, 15.3]] },
    { name: "Angola coastal (Soyo to Namibe)", status: "Operating", pts: [[-6.1, 12.4], [-8.8, 13.2], [-12.4, 13.5], [-15.2, 12.2]] },
    { name: "Lobito Corridor", status: "Operating", pts: [[-12.35, 13.55], [-12.8, 15.7], [-12.4, 16.9], [-11.8, 19.9], [-10.7, 22.2], [-10.7, 25.5]] },
    { name: "Khartoum to Port Sudan", status: "Operating", pts: [[15.6, 32.5], [17.7, 34.0], [19.6, 37.2]] },
    { name: "Kampala to Hoima", status: "Operating", pts: [[0.3, 32.6], [1.4, 31.4], [1.7, 31.7]] },
    { name: "Kampala to Juba", status: "Operating", pts: [[0.3, 32.6], [2.8, 32.3], [4.85, 31.6]] },
    { name: "Great North Road (Lusaka to Mbeya)", status: "Operating", pts: [[-15.4, 28.3], [-13.2, 30.2], [-10.2, 31.2], [-8.9, 33.5], [-7.8, 35.7]] },
    { name: "Malawi M1 (Lilongwe to Karonga)", status: "Operating", pts: [[-14.0, 33.8], [-11.5, 34.0], [-9.9, 33.9], [-8.9, 33.5]] }
  ]
};

// ---------- proximity and readiness scoring ----------
var SCORE_CFG = [
  { key: "ports", label: "Port", weight: 30, maxKm: 600 },
  { key: "pipelines", label: "Pipeline", weight: 25, maxKm: 400 },
  { key: "power", label: "Power grid", weight: 20, maxKm: 300 },
  { key: "roads", label: "Road corridor", weight: 15, maxKm: 200 },
  { key: "airports", label: "Airport", weight: 10, maxKm: 300 }
];

function toRad(d) { return d * Math.PI / 180; }

export function haversineKm(a, b) {
  var dLat = toRad(b[0] - a[0]);
  var dLng = toRad(b[1] - a[1]);
  var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

// Point-to-segment distance using a local equirectangular projection (fine for a few hundred km at these latitudes).
function segDistKm(p, a, b) {
  var kx = 111.32 * Math.cos(toRad(p[0]));
  var ky = 110.57;
  var ax = (a[1] - p[1]) * kx;
  var ay = (a[0] - p[0]) * ky;
  var bx = (b[1] - p[1]) * kx;
  var by = (b[0] - p[0]) * ky;
  var dx = bx - ax;
  var dy = by - ay;
  var len2 = dx * dx + dy * dy;
  var t = len2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2));
  var cx = ax + t * dx;
  var cy = ay + t * dy;
  return Math.sqrt(cx * cx + cy * cy);
}

// Share of the points a route can earn. Something that is only planned helps nobody today, so it earns none.
// Statuses were last checked in December 2026.
// Idle means built but out of use, such as the line to Mossel Bay since late 2020.
var CREDIT = { "Operating": 1, "Idle": 0.5, "Commissioning": 0.5, "Partly operating": 0.5, "Partly built": 0.5, "Planned": 0, "Proposed": 0 };

// Every item in a layer with its distance and credit, nearest first. Points without a status (ports, airports) exist.
export function nearby(lat, lng, key) {
  var p = [lat, lng];
  return INFRA[key].map(function (it) {
    var dist = Infinity;
    if (it.pos) dist = haversineKm(p, it.pos);
    else for (var j = 0; j < it.pts.length - 1; j++) dist = Math.min(dist, segDistKm(p, it.pts[j], it.pts[j + 1]));
    return { name: it.name, status: it.status || "Operating", dist: dist, credit: it.status ? CREDIT[it.status] : 1 };
  }).sort(function (a, b) { return a.dist - b.dist; });
}

// Development readiness 0-100 from distance to the nearest port, pipeline, grid line, road corridor and airport.
// Uses the basin centroid, so it is a coarse screening score and not a site assessment.
// Each part uses whichever item earns the most points, or the nearest existing one when nothing is in range.
// planned: a closer route that is not built, shown for information and never scored.
export function readinessScore(lat, lng) {
  var total = 0;
  var parts = SCORE_CFG.map(function (c) {
    var all = nearby(lat, lng, c.key);
    var pts = function (n) { return c.weight * n.credit * Math.max(0, 1 - n.dist / c.maxKm); };
    var best = all.filter(function (n) { return n.credit > 0; }).reduce(function (a, b) { return pts(b) > pts(a) ? b : a; });
    var plan = all.filter(function (n) { return n.credit === 0 && n.dist < best.dist && n.dist < c.maxKm; })[0];
    total += pts(best);
    return {
      key: c.key, label: c.label, name: best.name + (best.credit < 1 ? " (" + best.status.toLowerCase() + ")" : ""),
      dist: Math.round(best.dist), pts: Math.round(pts(best)), weight: c.weight,
      planned: plan ? { name: plan.name, status: plan.status.toLowerCase(), dist: Math.round(plan.dist) } : null
    };
  });
  return { score: Math.round(total), parts: parts };
}

// Nearest item in a layer, planned or not. The status goes in the name unless it is operating.
export function nearestInfra(lat, lng, key) {
  var n = nearby(lat, lng, key)[0];
  return { dist: n.dist, name: n.name + (n.status === "Operating" ? "" : " (" + n.status.toLowerCase() + ")"), status: n.status };
}
