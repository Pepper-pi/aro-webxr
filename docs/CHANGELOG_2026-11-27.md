# 27 November 2026

Preview only: `/v7-preview/smallmagic/` on the PR 2 branch. Live `/v7/` was not changed. Trees were not rebuilt or moved. The Mage stays staffless. Summoner holds the staff. Summoner and Puppetmaster stay separate.

## Block 48

On High, Maren, Bram, Sable, and Lumen use the bundled AvatarSample High files (A, B, and C). Those maps are 2048, not the 384 faces in the older companion files. Nothing is scaled down on High, color maps stay sRGB, and anisotropy stays high. There is no 4096 re-export in the repo, and none was added. Low still uses the bundled Phone samples at 512. The Long Lake bench sits a little higher so the seat and legs clear the flowers, and its lantern is a brass cage with amber glass instead of a white blob. A headless pass of the meadow, Long Lake, the canal, the sky deck, and the home hub still raises no page errors.

## Block 49

`@pixiv/three-vrm` 3.6.0 and `@pixiv/three-vrm-animation` 3.6.0 are both MIT (pixiv). Home Hub companions load the bundled AvatarSample High and Phone `.vrm` files through `VRMLoaderPlugin`, so `vrm.springBoneManager`, `vrm.expressionManager`, and `vrm.lookAt` stay live. Those files carry the VRM 0.0 extension. Sable and Lumen use AvatarSample C. Their twin-tail springs were exported with gravity at 0, so the tails sat out sideways. The hair joints now take a strong downward gravity and a light stiffness, then settle before the first frame, with a little wind after that.

Four clips, and only these four, play as idle, talk, greet, and nod. Each file was checked byte for byte against Sanami's open-vrma dataset (https://huggingface.co/datasets/Sanami/open-vrma). The source motion is Quaternius Universal Animation Library, CC0. Nothing from Mixamo, nothing from CMU, nothing unlicensed:

- `public/hearth/motion/Idle_Loop.vrma` is `quaternius/ual1/Idle_Loop.vrma`, 51020 bytes.
- `public/hearth/motion/Idle_Talking_Loop.vrma` is `quaternius/ual1/Idle_Talking_Loop.vrma`, 56660 bytes.
- `public/hearth/motion/Interact.vrma` is `quaternius/ual1/Interact.vrma`, 44532 bytes.
- `public/hearth/motion/Yes.vrma` is `quaternius/ual2/Yes.vrma`, 51012 bytes.

Near the player they look over, blink, smile, and play the greet. Now and then they look toward the closest companion and gesture. High stays on the 2048 maps. Low stays on the 512 maps. A headless pass of the meadow, Long Lake, the canal, the sky deck, and the home hub still raises no page errors.

## Block 50

`locar` 0.2.12 (MIT, https://github.com/AR-js-org/locar.js) and `@turf/distance` 7.2.0 (MIT) are the only new packages. Full AR.js and jsartoolkit are not installed. `locar.startGps()` and device orientation run only from the Enable Outdoor GPS tap, so a phone is not asked on load. Simulate Walk calls `locar.fakeGps` along the Seaside, Oregon promenade (the turnaround at 45.9934, -123.9298, walking north). Joystick movement offsets that same path. Distances on the nodes come from `@turf/distance`.

Coin and timber caches collect inside 35 m. Tier I Lush Patch, Tier II Relic Shrine, and Tier III Mythic Oasis are GPS beacons. Inside 40 m, Tag for Home Portal queues the hex for 72 hours in `localStorage` (`aro-wild`), with coins, timber, and shards. The Home Hub shows a wallet pill and a Home Portal board. Enter & Farm pays the tier and opens that Super Hex on the meadow. A headless pass of the meadow, Long Lake, the canal, the sky deck, the home hub, and Simulate Walk still raises no page errors.

## Block 51

`three-mesh-bvh` 0.8.3 is MIT (https://github.com/gkjohnson/three-mesh-bvh). Home Hub furniture, the television, and companion stand-ins build a bounds tree so the look ray uses that acceleration. The wallet pill sits under the top title, clear of the menu and gear. Looking at a companion or a prop fills a translucent cyan and gold disc with a small hand. The prompt is Talk, Move, Change Channel, or Fix Up.

Chairs, the tea table, the floor lamp, and a potted plant can be lifted, slid inside the room, rotated with R or the rotate button, and set down. The layout stays in `localStorage` (`aro-house`). Fix Up House spends coins and timber from `aro-wild` on a rug, a timber finish, and a hearth light. A first visit with an empty purse gets 24 coins and 8 timber once, so a 15 coin rug is in reach. A wood-cabinet television on the sideboard plays Seaside Surf, Lo-Fi Rain, or Starfield, and a 20 second Star-Catcher pays bonus coins. A headless pass of the meadow, Long Lake, the canal, the sky deck, the home hub, and Simulate Walk still raises no page errors.

## Block 52

The sky and water on Long Lake, the Lantern Canal, and the Seaside prom walk are the official Three.js `Sky` and `Water` from `three/addons/objects/Sky.js` and `Water.js`. They ship with three (MIT). Nothing new was installed. Day, dusk, and lantern rain set turbidity, rayleigh, mie, and the sun's elevation and azimuth. The water normal is drawn in a canvas, so no outside texture was added. High uses a 512 reflection. Low and a phone use 256. Dusk keeps the lake's glow, stars, and dark water. The reach disc is a thin ring at about a third of the old size, with a small translucent hand. While a chair or lamp is carried, the Use prompt stays hidden behind Rotate and Set down. A headless pass of the meadow, Long Lake in day and dusk, the canal, the sky deck, the home hub, and Simulate Walk still raises no page errors.

## Block 53

The anime look on High and desktop is the official three.js post stack: `OutlinePass`, a selective `UnrealBloomPass`, `SMAAPass`, and `OutputPass`, through `EffectComposer`. All of them already ship in three (MIT). Nothing new was installed, and `pmndrs/postprocessing` was not added. The outline sits on the player, the companions, and the hub props. Bloom is only the lanterns, the hearth flames, the canal lamps, and the Super Hex bursts. The sky, the water, and the reach disc stay out of that pass. Low and a phone leave the composer off and keep the existing page renderer. If the composer throws, that same renderer takes the frame. A headless pass of the meadow, Long Lake in day and dusk, the canal, the sky deck, the home hub, and Simulate Walk still raises no page errors.

## Block 54

The cel rim on High is a dark ink line from the official outline pass, thick enough to read on a character. Hearth and lantern bloom is a little stronger and softer. Low and a phone still leave the composer off.

`cannon-es` 0.20.0 (MIT) is a small physics world for crates, pots, a practice lantern, a practice dummy, and the hearth chairs, table, lamp, and plant. Idle bodies sleep. The map is not simulated. The reach disc still picks them up. Letting go throws them along the look, and they tumble and settle.

`@dgreenheck/three-pinata` 2.0.1 (MIT) pre-fractures the crates, pots, dummy, and practice lanterns. Fire, explosions, wind, and a blade swing break them. The pieces become cannon-es bodies, bounce, then fade. Low and a phone use fewer pieces and do not refracture. Characters and the story props are not broken. A broken pot or crate can drop a few coins. A headless pass of the meadow, Long Lake in day and dusk, the canal, the sky deck, the home hub, and Simulate Walk still raises no page errors.

## Block 55

The practice props are built in code: a planked crate with iron bands, a glazed clay pot with a lip, a straw dummy with a burlap head and a crossbar, and a glass lantern. The break still uses three-pinata, and the cut faces stay a lighter wood or clay. A hit holds the clock for about 60 ms, kicks the camera, and throws dust and splinters. Fire breaks add a short warm flash. Thrown props leave a short trail and puff when they land. Low and a phone keep fewer pieces and a smaller dust puff. The composer stays off there. A headless pass of the meadow, Long Lake in day and dusk, the canal, the sky deck, the home hub, and Simulate Walk still raises no page errors.

## Block 56

`geo-three` 0.1.15 (MIT, Tentone) lays map tiles under the outdoor walk. The pictures are the standard OpenStreetMap map from `tile.openstreetmap.org`, fetched for the ground under the camera and not stored here. A paint pass turns them toward cobble, moss, and sand, so the prom reads as part of the meadow rather than a raw street map. Low and a phone stop at a coarser zoom and use a lighter wash. The credit stays on screen. The composer stays off on Low and a phone. A headless pass of the meadow, Long Lake in day and dusk, the canal, the sky deck, the home hub, Simulate Walk, and the desktop prom still raises no page errors.

## Block 57

The outdoor walk no longer shows the street-map picture. Each tile is sorted into water, park, sand, road, and building, and the names and icons are left out. Grass, flowers, cobble, and sand are drawn from that mask. Water uses the same three.js water as Long Lake, seen through the holes. Building shapes become small cottages with roofs, and a few trees and lanterns stand by the paths. Low and a phone use a coarser mask, fewer cottages, and no composer. The OpenStreetMap credit stays on screen. These community tiles are only for this preview. A public launch needs our own tile server or a vector source.

## Block 58

The prom is built from a small OpenStreetMap extract, not from the raster picture. The ground is grass. The beach is sand. The ocean uses the same water as Long Lake. Streets and the promenade are cobble ribbons on the real lines, with lanterns and trees. Buildings use the real footprints, one or two storeys, with a pitched roof and a warm window strip that brightens at dusk. The beacons are small crystals with a parchment tag that shows only up close. Low and a phone use fewer houses, trees, and lanterns, and the composer stays off. The OpenStreetMap credit stays. A public launch needs our own vector source.

## Block 59

The prom still uses the OpenStreetMap extract for where things stand. The houses, trees, lanterns, roads, benches, fences, and stalls are pieces from Kenney's Fantasy Town Kit (CC0). The sky uses the meadow's colours and sun. A public launch still needs our own vector source.

## Block 60

The outdoor town is parked behind `?town=1`. Without that flag the walk is the sand disc and locar markers from before Block 56. See `docs/PARKED_OUTDOOR_TOWN.md`.

## Luxor

A Luxor button places Pepper, the clothed AvatarSample A, about 1.5 m in front of the camera. A phone or Low uses the lighter file. She is not labeled CC0. Idle and greet are the existing Quaternius clips.
