# Dams and hydropower layer

`public/dams.json` is made by `tools/dams/build.py` from Global Dam Watch v1.0 (Lehner et al. 2024) and the Global Power Plant Database v1.3.0 (World Resources Institute). Both are CC BY 4.0, so keep the credits on the Data & Sources page.

It lists named dams that store 100 million m³ or more, and plants of 10 MW or more. A plant joins a dam when the names match within 20 km, or when it is within 3 km. Ten plants take newer figures from the reports linked in the file.

Fixed by hand: Owen Falls is given the whole of Lake Victoria as storage, so no storage is shown. Mwadingusha and Imboulou were listed twice. Corumana's 166 MW looks like a misplaced decimal point, so no power is shown. Lukuni's 312 MW is not believable and is left out.

Limits: MW is the most a plant can make. Drought cuts it, often sharply. The five plants added by hand (Julius Nyerere, Kafue Gorge Lower, Zungeru, Karuma, Nachtigal) are placed to within a few kilometres. Newer small plants are missing. The layer does not affect the readiness score.
