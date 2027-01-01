# The ontology: one model under correlation and forecasting

An ontology is a list of the kinds of things in a subject and the named links between them. GeoIndex's is in `src/model/ontology.js`.

## How it works

- **Objects** have a type: basin, country, company, project, upcoming work, licensing round, contract, licence or venture, field, well, rock formation, play, infrastructure, gas flare, published figure, study, basin type.
- **Links** have a name and a direction, such as `awarded_to` from a piece of work to a company. `RELS` says which types each link may join.
- **Nothing is typed in twice.** `build()` reads the site's data files every time, so an object cannot drift from its record. To change an object, change its record.
- **Every object says where it came from**, with a page to open, a source link, or both where the record has them.
- **One company, one object.** `NAMES` joins spellings ("OneSubsea", "SLB OneSubsea") and splits joint awards. A test fails when a new record has a joined-up name that is not in the table.
- **Checks run on every test run:** no broken links, no link between the wrong types, nothing joined to nothing.

- **Every link says how sure it is.** *Reported* links carry the source they came from, and a date where there is one. *Worked out* links are calculated from positions. *Our reading* marks sorting done by GeoIndex with no source of its own. A test fails if a reported link has no source.

## Owners and fields

`src/data/licences.js` holds 65 licences and ventures, who owns what share, and the fields under them. Where a source gives only part of the split, `gap` holds the rest and who shares it. Nigeria is far from complete: the register lists some 130 more leases. Add a licence only with a source for its shares. A test checks that each adds up to 100%.

## On the server

`server/ontology.js` builds the model once and answers questions from any part of the site or another program. Read only, no key.

| Address | Answer |
|---|---|
| `/api/ontology` | Types, what each link means, counts |
| `/api/ontology/find?q=eni&type=company` | Objects by name |
| `/api/ontology/object/company:eni` | One object and every link, with source, date and certainty |
| `/api/ontology/path?from=company:saipem&to=company:tullow-oil` | How two things are joined |
| `/api/ontology/all` | Everything |

- **Ask** reads it for who owns what, who is active in a basin, who works next door, and how two companies are joined.
- **Alerts** can follow a company. News about a project it owns, runs or supplies then reaches the follower, with the reason.
- `src/data/rigs.js` holds offshore rigs on hire, mostly from their owners' fleet reports. Each has the date of its report.
- `src/data/regulators.js` holds who grants rights in each country. Names with no source are marked "ours", not "reported".
- `src/data/history.json` holds every dated change to basins, projects, leads, rounds, licences and rigs, rebuilt from the git log by `node tools/history/record.mjs`. Run that after changing a data file, or a test fails. `asOf()` in `src/model/history.js` gives the records as they stood on any day since. It starts on 28 December 2026 (later for some sets), so it cannot test old forecasts yet.
- `GET /api/history?id=project:bonga_sw` lists changes to one record. `GET /api/history/projects?day=2026-12-30` gives a set as it stood that day.
- Still to do: vessels other than rigs, land rigs, and the rest of the licences.

To add a link type: add it to `RELS`, create it in `build()`, and add an input to `INPUTS` in `learn.js` if forecasts should see it.

## Correlation and forecasting

`src/model/learn.js` reads its inputs by walking links. `node tools/ontology/score.mjs` tests every method and writes `src/data/ontologyScores.json`. Run it after any data change.

- **Target:** undiscovered oil and gas in the middle case, in oil equivalent, for basins with a US Geological Survey range.
- **Test:** one whole study is hidden at a time, because basins in the same report are alike. Settings are chosen without seeing the hidden basins.
- **Simple rule:** the middle value for basins of the same type. A method replaces it only when its error is lower in 9 of 10 re-draws of the basins. The site switches by itself when that happens.
- **Correlations** are rank correlations. Each is called real only if it survives an allowance for the number tried.

Results on 1 January 2027, 38 basins from 22 studies. Error is in natural-log units, lower is better.

| Method | Error | Beats the simple rule in |
|---|---|---|
| Typical for its basin type (simple rule, in use) | 1.257 | |
| Facts about the basin alone | 1.343 | 17% of re-draws |
| Facts and linked records | 1.229 | 60% |
| Average of the five most alike | 1.289 | 30% |

- Adding links beat facts alone in 94% of re-draws. Links shuffled between basins did as well in 17 of 200 tries. So the links probably carry information, but 38 basins cannot prove they beat the simple rule.
- The range shown held the published figure for 76% of hidden basins. It was built to hold 80%.

## Tried and not used: operator links in the US gas forecast

The same idea was tested on Marcellus and Utica wells, where there is far more data. Standing in January 2019, 2021, 2022, 2023 and 2024 in turn, later wells were forecast with and without knowing who drilled each neighbour. Giving the same operator's wells more weight, or adding each operator's past record, changed the typical miss by about one point either way and did not lower the overall error. The state files also name today's owner, not always the driller. The gas forecast was left as it was.

## Limits

- Basin positions are single points and areas are treated as circles when looking for nearby things.
- Basins the survey has not sized are often less promising, so forecasts for them probably run high.
- Links show that two things go together, not that one causes the other.
