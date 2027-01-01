// All 54 African nations. The words live in ./nations/, the figures in /nations/<code>.json, built by tools/nations/build.py.
import a from "./nations/north-west.js";
import b from "./nations/centre-south.js";
import c from "./nations/east.js";
export const NATIONS = { ...a, ...b, ...c };
