# Parked: the outdoor town

The Seaside outdoor town is off unless the page is opened with `?town=1`. Without that flag, Simulate Walk and outdoor GPS use the sand disc, sky, and locar markers from before Block 56. The code, the Kenney files, and the OpenStreetMap note stay in the tree. The on-screen OpenStreetMap credit shows only while the town is on.

## What Blocks 56–59 tried

- Block 56 laid the standard OpenStreetMap raster under the walk.
- Block 57 tried to read those tiles as grass, sand, road, and building, and drew the result.
- Block 58 dropped the raster and built the walk from a small OpenStreetMap extract (`prom-town.json`): grass, sand, water, road ribbons, and extruded roofs.
- Block 59 kept that layout and dressed it with Kenney Fantasy Town Kit pieces (CC0): walls, roofs, trees, lanterns, roads, benches, fences, and stalls. The sky was switched to the meadow colours.

## Why it fell short

The ground stayed a flat field. Kit houses read as long modular rows, not cottages along a lane. Paths did not read at street level. The horizon kept a hard edge. It never looked like a cozy painted town.

## The likely real fix

Build a hand-authored, or AI-laid-out, city block from a kit, the way the hub block is built. Use a real map only as a loose seed for where the lane and the water sit, not as the mesh.
