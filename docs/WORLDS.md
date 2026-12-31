# Worlds: shared controls

Every walkable world (Chautari, Kathmandu, the showroom, Soltini Casino, the clothing and jewellery shops, Rosie, Nepville) gets the same controls from one hook, `useWorld` in `src/world/useWorld.tsx`. Change a shared control there, once, and every world gets it.

| Part | What it is | File |
| --- | --- | --- |
| Top bar | Profile badge, Shop, Phone, Settings, Game list | `src/world/WorldTop.tsx` |
| Dock | Places, bike, Emotes, camera | `useWorld().dock()` |
| Popups | Friends' calls, Phone (Friends, Taxi, Camera, Gallery), Shop, Bikes, Emotes, photo preview | `useWorld().overlays` |
| Phone | Handset, friends, taxi list, gallery | `src/phone/` |

## Add a new world

```tsx
import { useWorld } from '@/src/world/useWorld';

const world = useWorld({
  place: 'My world',                      // shown on the phone and saved with photos
  pause: () => stopWalking(),             // optional: stop moving when a popup opens
  places: { open: () => showMap(true) },  // optional: the map button (label defaults to "Places")
  emote: (name) => playEmote(name),       // optional: the Emotes button (default list Namaste, Wave, Salute, Dance)
  ride: { riding, toggle: (on) => mount(on) }, // optional: the bike button and its panel
  noCalls: racing,                        // optional: true while a friend's call would interrupt
  snap: () => (capture.current = true),   // optional: the camera; then call world.photo(uri)
});

// In the screen:
{world.top(titleBadge)}        // top bar; anything passed sits in the middle
{world.dock(extraButtons)}     // bottom dock; extras go after the shared buttons
{world.overlays}               // last, above everything
// Pause the world's input while world.busy is true.
```

Leave an option out and its button disappears (Rosie and Nepville pass only `place`, so they get the top bar and a phone with the Gallery). The phone shows Camera only when `snap` is given, while Taxi is on the phone everywhere. Kathmandu passes `taxis` and `book` to show distances and drive you there; from any other world the same stops cost the same 100 coins and open `/kathmandu?taxi=<stop>`.

For the photo: on the frame after `snap` asks for one, call `capture(gl)` from `src/phone/photos.ts` right after drawing, then `world.photo(uri)` (shows it and keeps it in the Gallery) or `world.photo(uri, true)` (keeps it quietly, as Kathmandu's camera mode does).

Indoor worlds use `useIndoor` (`src/lounge/IndoorControls.tsx`), which adds walking, the camera lock and zoom on top of `useWorld`: call `useIndoor(pos, tilt, { place, places, exit, leave })`, then render `indoor.top()`, `indoor.controls()` and `indoor.overlay`.

## Vehicles: riding and driving

Every vehicle in every world moves by one function, `drive()` in `src/vehicles/drive.ts`: gas, brakes, coasting, reverse, wider turns at speed, grip, drifting with a three-step boost, and sliding along walls. A vehicle is only a row of numbers in `src/vehicles/specs.ts`, where each number is explained. The tests already run a car through the same code.

- To change how a bike feels, edit its row in `specs.ts`: pick-up, brakes, turning, grip, drift length (`slide`), drift charge, boost time and strength. Top speed and weight are `speed` and `kilos` in `src/vehicles/garage.ts`. The bars in the shop are worked out from the same numbers.
- To add a bike to rent or buy: a row in `garage.ts`, a row in `specs.ts`, a model in `src/vehicles/models/`, a picture in `BikePicture.tsx` and a display in its shop. Models use the joint codes in `parts.ts`: wheels turn, pedals go round, and everything on the fork steers.
- To add a car: add a row in `specs.ts` (`lean` just below 0, because cars roll outward), an entry in `garage.ts` if people can rent or buy it, and its mesh. `src/vehicles/drawRide.ts` seats the rider like a bike's, so a car needs its own drawing there.
- To let people ride in a new world: call `drive(p, state, spec, controls(...), dt, { open })` each frame, where `open(x, z)` says if the ground is free, then `chase()` for the camera, and draw with `rideDrawer`. Indoor worlds get all of this from `useIndoor`.
- `DriftButton.tsx` is the Drift button and the Space key. `aim()` steers a vehicle to a spot by itself; computer racers can use it.

## The exit door of a building

Every building you walk into has the same exit door (owner decision): double doors that slide open as you come near, an EXIT sign and one street view behind them. It all lives in `src/world/exitDoor.ts`. Durbar Mall is the exception and keeps its elevator.

For a new building:

1. Say where the door is: `const exit: Exit = { z: front - 0.05, side: 1, to: 'Durbar Marg' }`. `side` is -1 if people leave towards -z; `size: 1.6` makes a bigger door.
2. Leave a gap in the wall: `gap.half` each side of x = 0, `gap.height` high (times `size`). Start the player at least 2.6 m from the wall.
3. In the renderer: `const door = exitDoor(upload, exit)`, then `door(p, draw)` every frame. Stop the camera at `cameraWall(exit)`.
4. In the screen: pass `exit` and `leave` to `useIndoor`. It leaves when you walk through, and `indoor.byExit` says when to show an exit button.

Add the building to the list in `src/world/exitDoor.test.ts`, which walks out of each one.

## Leaving a game

Leaving any game puts the player back in the world they came from, where they were standing (owner decision). `useWayBack` in `src/world/wayBack.ts` does it: it closes the game list and the game on top of the nearest world. A game opened from a link has no world underneath, so it goes to Chautari.

- Open games with `router.push`, never `replace`, so the world stays open underneath.
- Add a new world's route and name to `worldNames`, or games will skip past it.
- Result screens take `leave={menu.leave}`. Between deals of an unfinished match pass `menu.requestHome`, which asks first.

## Moves: running, slides, emotes and dances

Every full-body move lives in one file, `src/character/moves.ts`. A move is a list of joint angles over time; the shared shader (`src/lounge/worldVertex.ts`) bends the body, and skirts and capes follow the legs. Hold Shift, or push the stick all the way, to run.

To add a dance:

1. In `moves.ts`, write a function of time that returns `pose({ ... })` with angles in degrees, and add it to `emotes`.
2. Add its name to `basicEmotes` in `src/world/useWorld.tsx`. Chautari has its own longer list, `gestures` in `src/lounge/life.ts`.

A new world gets running by calling `gait(player, metresMoved, dt)` each frame and drawing the player inside `withMoves(...)`; its renderer needs the `body` uniform.

## Friends on the phone

Four computer characters (Dolma, Gaurav, Sudikshya, Subhash) video call the player in the upper left of any world and ask for one thing: play a game, come to an indoor world, or meet at a spot in Kathmandu. Saying yes and doing it pays 500 or 1,000 coins. They are the same characters as at the game tables, so a friend who invites you sits opposite you.

| File in `src/phone/` | What it holds |
| --- | --- |
| `friends.ts` | Who they are, what they ask, what they say, rewards, and the rules as pure functions. Add friends, places and lines here. |
| `FriendsProvider.tsx` | Saved state for the whole app; notices finished games and pays the coins |
| `FriendCalls.tsx` | Ringing, video chat, thank-you and the reminder; part of `useWorld().overlays` |
| `FriendsApp.tsx`, `ErrandActions.tsx` | The Friends app, and the Play / Walk / Taxi buttons |
| `meetups.ts` | Where a friend stands in Kathmandu |

- The first call comes after 45 to 75 seconds in a world, then every 2.5 to 6 minutes, only when no menu, race or other request is open. After a request or a no, that friend rests for five minutes. **Do not disturb** in the Friends app stops all calls.
- A game counts when one more solo game of that kind is finished. A visit counts on entering the world whose `place` matches. A meeting counts within 4.2 m of the friend.
- The ringtone (`assets/sounds/ring.wav`) was synthesised for the game and follows the Sound setting.
- Owner decision, 2026-12-29: real calls and group calls between players wait until after publishing. They need networking and a separate approval.
