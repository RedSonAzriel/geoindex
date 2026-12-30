import test from "node:test";
import assert from "node:assert/strict";
import { parseLas, wellName, limits, thin } from "../src/lib/las.js";
const head = (wrap = "NO") => `~Version\n VERS. 2.0 : v\n WRAP. ${wrap} : w\n~Well\n NULL. -999.25 : null\n WELL. ANY ET AL 12-34 : WELL\n DATE. 12:30:05 : TIME\n~Curve\n DEPT.M : depth\n GR.GAPI 01 02 : gamma\n RHOB.G/C3 : density\n~ASCII\n`;

test("reads curves, units, gaps and values that hold colons", () => {
  const l = parseLas(head() + "100 50 2.5\n101 -999.25 2.6\n102 70 2.7\n");
  assert.equal(wellName(l), "ANY ET AL 12-34"); assert.equal(l.well.find((m) => m.name === "DATE").value, "12:30:05");
  assert.deepEqual(l.curves[1].data, [50, null, 70]); assert.equal(l.curves[2].unit, "G/C3"); assert.deepEqual(l.depth.data, [100, 101, 102]);
});
test("reads wrapped files, Windows line ends, and logs recorded upwards", () => {
  assert.deepEqual(parseLas(head("YES") + "100\n50 2.5\n101\n60 2.6\n").curves[1].data, [50, 60]);
  assert.deepEqual(parseLas((head() + "101 60 2.6\n100 50 2.5\n").replace(/\n/g, "\r\n")).curves[1].data, [50, 60]);
});
test("refuses files it could get wrong, in plain words", () => {
  assert.throws(() => parseLas("hello"), /No curves/);
  assert.throws(() => parseLas(head()), /no readings/);
  assert.throws(() => parseLas(head() + "100 50\n101 60 2.6 7\n"), /cannot be lined up/);
  assert.throws(() => parseLas(head().replace("2.0 : v", "3.0 : v") + "100 50 2.5\n"), /LAS 3/);
});
test("a spike does not flatten the scale, and thinning keeps thin beds", () => {
  const v = Array.from({ length: 5000 }, (_, i) => i % 10); v[2500] = 1e6;
  assert.ok(limits(v)[1] < 100);
  assert.ok(thin(v.map((_, i) => i), v, 100).some((q) => q[2] === 1e6));
});
