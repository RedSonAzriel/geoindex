# Earthquakes on the map

A switch on the Basin Map shows earthquakes of magnitude 4 or more around Africa in the past year, from the US Geological Survey catalogue. The data is free and in the public domain. No key is needed.

- `src/data/quakes.js`: the outline of the area, the question sent to USGS, and what is kept from the answer.
- `GET /api/quakes` in `server/live.js`: our server asks USGS at most once every 5 minutes. Visitors never contact USGS. If USGS stops answering, the last good list is served with its own time, and the map says it is late.
- `src/components/Quakes.jsx`: the key, and the check every 5 minutes while the switch is on.

## Limits

- Below about magnitude 4 the USGS catalogue for Africa is nearly empty, so small earthquakes, including any caused by oil and gas work, will mostly be missing.
- USGS writes a depth of 10 km when it cannot work the depth out. On 1 January 2027 that was 148 of 155 events. The map says "Depth not well known" for these.
- Positions can be out by 10 km or more.
- The nearest basin is measured to the basin's centre, not its edge.
- This is a record of what happened, not a hazard assessment. Site design needs a proper seismic study.
- Earthquakes do not feed any score, forecast or total on the site.
