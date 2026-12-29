// Basin stages, least to most advanced, with their colours. The database allows the same list (db/schema.sql).
export const STATUS_ORDER = ["Frontier", "Exploration", "Appraisal", "Development", "Production"];
export const STATUS_CLR = { Frontier: "#a78bfa", Exploration: "#fbbf24", Appraisal: "#60a5fa", Development: "#f472b6", Production: "#34d399" };
export const STATUS_TEXT = {
  Frontier: "few or no wells",
  Exploration: "being explored",
  Appraisal: "discoveries, no approved project",
  Development: "a field is approved and being built",
  Production: "oil or gas is being produced and used or sold"
};
