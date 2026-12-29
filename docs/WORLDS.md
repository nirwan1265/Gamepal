# Worlds: shared controls

Every walkable world (Chautari, Kathmandu, the showroom, Soltini Casino, the clothing and jewellery shops, Rosie, Nepville) gets the same controls from one hook, `useWorld` in `src/world/useWorld.tsx`. Change a shared control there, once, and every world gets it.

| Part | What it is | File |
| --- | --- | --- |
| Top bar | Profile badge, Shop, Phone, Settings, Game list | `src/world/WorldTop.tsx` |
| Dock | Places, bike, Emotes, camera | `useWorld().dock()` |
| Popups | Phone (Taxi, Camera, Gallery), Shop, bike rental, Emotes, photo preview | `useWorld().overlays` |
| Phone | Handset, taxi list, gallery | `src/phone/` |

## Add a new world

```tsx
import { useWorld } from '@/src/world/useWorld';

const world = useWorld({
  place: 'My world',                      // shown on the phone and saved with photos
  pause: () => stopWalking(),             // optional: stop moving when a popup opens
  places: { open: () => showMap(true) },  // optional: the map button (label defaults to "Places")
  emote: (name) => playEmote(name),       // optional: the Emotes button (default list Namaste, Wave, Salute, Dance)
  ride: { riding, toggle: (on) => mount(on) }, // optional: the bike button and rental panel
  snap: () => (capture.current = true),   // optional: the camera; then call world.photo(uri)
});

// In the screen:
{world.top(titleBadge)}        // top bar; anything passed sits in the middle
{world.dock(extraButtons)}     // bottom dock; extras go after the shared buttons
{world.overlays}               // last, above everything
// Pause the world's input while world.busy is true.
```

Leave an option out and its button disappears (Rosie and Nepville pass only `place`, so they get the top bar and a phone with the Gallery). The phone shows Camera only when `snap` is given, and Taxi only when `taxis` is given (Kathmandu).

For the photo: on the frame after `snap` asks for one, call `capture(gl)` from `src/phone/photos.ts` right after drawing, then `world.photo(uri)` (shows it and keeps it in the Gallery) or `world.photo(uri, true)` (keeps it quietly, as Kathmandu's camera mode does).

Indoor worlds use `useIndoor` (`src/lounge/IndoorControls.tsx`), which adds walking, the camera lock and zoom on top of `useWorld`: call `useIndoor(pos, tilt, { place, places })`, then render `indoor.top()`, `indoor.controls()` and `indoor.overlay`.
