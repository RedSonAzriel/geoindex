function cell(v) {
  var s = String(v === null || v === undefined ? "" : v);
  // A leading =, +, - or @ would run as a formula in a spreadsheet, so text cells get a quote mark in front.
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
export function saveCsv(name, header, rows) {
  var url = URL.createObjectURL(new Blob(["\ufeff" + [header].concat(rows).map(function (r) { return r.map(cell).join(","); }).join("\n")], { type: "text/csv" }));
  var a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
}
