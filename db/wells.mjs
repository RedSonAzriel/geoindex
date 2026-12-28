// The three transcribed well tables in one shape: { dataset, name, country, data }.
import { WELLS_KENYA } from "../src/data/wellsKenya.js";
import { WELLS_ROVUMA } from "../src/data/wellsRovuma.js";
import { WELLS_TZ_BLOCK2 } from "../src/data/wellsTanzania.js";

export function wellRecords() {
  return [["kenya", WELLS_KENYA, "Kenya"], ["rovuma", WELLS_ROVUMA, null], ["tanzania-block-2", WELLS_TZ_BLOCK2, "Tanzania"]]
    .flatMap(([dataset, rows, country]) => rows.map((w) => ({ dataset, name: w.name, country: w.country || country, data: w })));
}
