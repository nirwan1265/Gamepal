# Old files

Copies of code from before it was split up, kept for reference. The game does not use them.

- `kathmandu/render.ts.txt`: the original single-file Kathmandu renderer (1,992 lines) from before it was split into `src/kathmandu/render.ts`, the `render*.ts` modules and the per-place `draw*.ts` files. Saved as `.txt` so the build and typecheck ignore it.
- `kathmandu/buddha.ts.txt`: the Swayambhu Buddha built in code, before the Blender model in `tools/blender/` replaced it.
- `lounge/Dusk.tsx.txt`, `lounge/IndoorControls.tsx.txt`: the top bar and indoor controls before they moved into the shared `src/world/` controls.
- `games/skate/park.ts.txt`: the skate park layout in world metres at Swayambhu, before it moved to New Road as New Skate Park.
- `kathmandu/kantiPathStreet.ts.txt`: the first Kanti Path meshes, with the first Mahankal temple, before the temple was rebuilt in `mahankal.ts` and the road surface moved to `kantiBend.ts`.
- `kathmandu/jamalPath.ts.txt`: Jamal's layout with its one-way traffic, before `cityTraffic.ts` made the road two-way.
- `lounge/worldVertex.ts.txt`: the shared character shader from before running, sliding and dances became poses in `src/character/moves.ts`.
- `kathmandu/renderDash.ts.txt`: Kathmandu Dash drawing with the first, flat slide.
- `rosie/mesh.ts.txt`: Rosie's meshes with its own exit door, before that door moved to `src/world/exitDoor.ts` for every building.
- `lounge/indoor.ts.txt`: indoor walking from when a bicycle was only a faster walk, before `src/vehicles/`.
- `lounge/rentals.ts.txt`, `lounge/RentalPanel.tsx.txt`, `lounge/cycles.ts.txt`: the five rental bikes, their panel and the rental stand in Chautari, before Pangra Cycles and `src/vehicles/garage.ts`.
- `character/model.ts.txt`, `head.ts.txt`, `haircuts.ts.txt`: the characters before body types moved to `src/character/body.ts` and hair was made of fine strands, with the dotted eye glitter and shimmer lipstick.
- `kathmandu/jamalPath.twoWay.ts.txt`: Jamal's layout with the separate Durbar Marg traffic loop (`margTraffic`) and the Mayalu lanes, before `roundabouts.ts` put them in order.
- `games/skate/`: skateboarding with 11 flips, nine grabs, and specials that needed a height and a stick sequence, before `tricks.ts` and the one SPECIAL button.
- `nepville/`: the first Nepville, with numbered beds, one animal of each kind, no watering and painted menu pictures (`art/`), before land, homes, mills and food stations stood on the farm.
