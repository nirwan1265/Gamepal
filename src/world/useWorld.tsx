// Everything every world shares: the top bar, the bottom dock (places, bike, emotes, camera)
// and their popups (phone, shop, bikes, emotes, photo). A world calls useWorld once,
// tells it what is special about the place, and renders `top`, `dock` and `overlays`.
// See docs/WORLDS.md.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { Image, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useWallet } from '@/src/arcade/WalletProvider';
import { Shop } from '@/src/arcade/ShopModal';
import { Button, ui } from '@/src/casino/controls';
import type { Game } from '@/src/data/games';
import { Shortcut } from '@/src/lounge/Dusk';
import type { Go } from '@/src/phone/ErrandActions';
import { FriendCalls } from '@/src/phone/FriendCalls';
import type { FriendName } from '@/src/phone/friends';
import { Phone, TaxiRide, type App, type TaxiOption } from '@/src/phone/Phone';
import { shrink, usePhotos } from '@/src/phone/photos';
import { rideTime, taxiStops, type TaxiKey } from '@/src/phone/taxi';
import { vehicles, type Vehicle } from '@/src/vehicles/garage';
import { GaragePanel } from '@/src/vehicles/GaragePanel';
import { useGarage } from '@/src/vehicles/useGarage';
import { useTutorial } from '@/src/tutorial/TutorialProvider';
import { WorldHeader } from './WorldTop';

export const basicEmotes = ['Namaste', 'Wave', 'Salute', 'Dance'] as const;

export type WorldOptions = {
  /** Shown on the phone and saved with each photo. */
  place: string;
  /** Stop walking when a popup opens. */
  pause?: () => void;
  /** The map button. Leave out for a world without a places list. */
  places?: { label?: string; open: () => void };
  /** Play an emote. Leave out for a world without emotes. */
  emote?: (name: string) => void;
  emotes?: readonly string[];
  /** The bike button. Leave out for a world without bikes. */
  ride?: {
    riding: boolean;
    /** Get on or off; the model is set when the bike panel picks another bike. */
    toggle: (on: boolean, model?: Vehicle) => void;
    /** False when the current bike can't be ridden here (tapping opens the bike panel instead). */
    can?: boolean;
    /** True where motorbikes are not allowed; the bike panel then says so. */
    footpath?: boolean;
    /** Text shown in the bike panel instead of the bikes, e.g. "Walk back to the street". */
    blocked?: string;
  };
  /** Take a photo now (the camera button and the phone's Camera app). Leave out for no camera.
   *  The world then calls `photo(uri)` with the picture. */
  snap?: () => void;
  /** Taxi stops with distances, and the ride itself. Kathmandu gives its own; everywhere else
   *  the taxi drives to the same stops and opens Kathmandu there. */
  taxis?: TaxiOption[];
  book?: (key: TaxiKey, fare: number) => void;
  /** Walk or take a taxi to a friend who is waiting (Kathmandu only). */
  go?: Go;
  /** True while something is going on that a friend's call should not interrupt, such as a race. */
  noCalls?: boolean;
};

export function useWorld(o: WorldOptions) {
  const { width } = useWindowDimensions();
  const { wallet, spend } = useWallet();
  const router = useRouter();
  const { mine } = useGarage();
  const gallery = usePhotos();
  const tutorial = useTutorial();
  const [panel, open] = useState<'phone' | 'rent' | 'emote' | 'photo'>();
  const [shop, setShop] = useState<Game | 'all'>();
  const [picture, setPicture] = useState('');
  const [app, setApp] = useState<App>('home');
  const [dial, setDial] = useState<FriendName>();
  const dialled = useCallback(() => setDial(undefined), []);
  const show = (p: typeof panel) => {
    o.pause?.();
    open(p);
  };
  const close = () => {
    if (panel === 'phone') tutorial.did('phone closed');
    open(undefined);
  };
  const openPhone = (first: App = 'home') => {
    setApp(first);
    tutorial.did('phone opened');
    show('phone');
  };

  // A taxi from outside Kathmandu: pay, watch the ride, then arrive at the stop.
  const [ride, setRide] = useState<{ name: string; cost: number; ms: number }>();
  const riding = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(riding.current), []);
  async function rideToKathmandu(key: TaxiKey, cost: number) {
    if (!(await spend(cost))) return;
    close();
    const ms = rideTime(Infinity);
    setRide({ name: taxiStops.find((t) => t.key === key)!.name, cost, ms });
    riding.current = setTimeout(() => {
      setRide(undefined);
      // `trip` is new each time, so the same stop works twice in a row.
      router.dismissTo({ pathname: '/kathmandu', params: { taxi: key, trip: String(Date.now()) } });
    }, ms);
  }

  /** Keep a photo in the Gallery, and show it unless `quiet`. An empty uri means the capture failed. */
  function photo(uri?: string, quiet = false) {
    if (uri) shrink(uri).then((small) => gallery.add({ uri: small, place: o.place, at: Date.now() }));
    if (quiet) return;
    setPicture(uri ?? '');
    open('photo');
  }

  const top = (children?: React.ReactNode, room = width - 24) => (
    <WorldHeader width={room} openShop={() => setShop('all')} openPhone={() => openPhone()}>
      {children}
    </WorldHeader>
  );

  const cycle = o.ride;
  const dock = (extra?: React.ReactNode) => (
    <>
      {o.places && <Shortcut mark="places" icon="map" label={o.places.label ?? 'Places'} onPress={o.places.open} />}
      {cycle && (
        <Shortcut
          icon="cycle"
          label={cycle.riding ? 'Dismount' : mine ? 'Ride ' + vehicles[mine.model].name : 'Get a bike'}
          onLongPress={() => show('rent')}
          onPress={() => (mine && cycle.can !== false ? cycle.toggle(!cycle.riding) : show('rent'))}
        />
      )}
      {o.emote && <Shortcut icon="emote" label="Emotes" onPress={() => show('emote')} />}
      {o.snap && <Shortcut icon="camera" label="Take photo" onPress={o.snap} />}
      {extra}
    </>
  );

  const card = (title: string, body: React.ReactNode, wide = false) => (
    <View style={ui.cover}>
      <View
        accessibilityViewIsModal
        style={[ui.panel, wide && { width: '94%', maxWidth: 870, maxHeight: '95%' }, panel === 'photo' && { height: '100%' }]}
      >
        <View style={ui.head}>
          <Text style={ui.title}>{title}</Text>
          <Button title="Close" onPress={close} />
        </View>
        {body}
      </View>
    </View>
  );

  const overlays = (
    <>
      <FriendCalls
        place={o.place}
        hold={!!panel || !!shop || !!ride || !!o.noCalls || tutorial.active}
        go={o.go}
        dial={dial}
        dialled={dialled}
        openFriends={() => openPhone('friends')}
      />
      {panel === 'phone' && (
        <Phone
          close={close}
          coins={wallet.coins}
          place={o.place}
          taxis={o.taxis ?? taxiStops.map((t) => ({ ...t }))}
          book={o.book ?? rideToKathmandu}
          camera={
            o.snap &&
            (() => {
              close();
              o.snap?.();
            })
          }
          photos={gallery.photos}
          remove={gallery.remove}
          start={app}
          go={o.go}
          call={(who) => {
            close();
            setDial(who);
          }}
        />
      )}
      {panel === 'rent' &&
        cycle &&
        card(
          'Bikes',
          cycle.blocked ? (
            <Text style={ui.text}>{cycle.blocked}</Text>
          ) : (
            <GaragePanel
              footpath={cycle.footpath}
              riding={cycle.riding}
              mount={(on, model) => {
                cycle.toggle(on, model);
                close();
              }}
            />
          ),
          true,
        )}
      {panel === 'emote' &&
        o.emote &&
        card(
          'Emotes',
          <ScrollView contentContainerStyle={ui.row}>
            {(o.emotes ?? basicEmotes).map((name) => (
              <Button
                key={name}
                title={name}
                onPress={() => {
                  close();
                  o.emote?.(name);
                }}
              />
            ))}
          </ScrollView>,
        )}
      {panel === 'photo' &&
        card(
          'Photo',
          picture ? (
            <>
              <Image source={{ uri: picture }} resizeMode="contain" style={{ flex: 1 }} />
              <Text style={ui.sub}>Saved to your phone’s Gallery</Text>
            </>
          ) : (
            <Text style={ui.text}>Couldn’t capture this view</Text>
          ),
        )}
      {ride && <TaxiRide {...ride} />}
      {shop && <Shop initial="games" game={shop === 'all' ? undefined : shop} close={() => setShop(undefined)} />}
    </>
  );

  return {
    top,
    dock,
    overlays,
    photo,
    photos: gallery.photos,
    /** Open the shop, at a game's page when given. */
    openShop: (game?: Game) => setShop(game ?? 'all'),
    openPhone,
    openRentals: () => show('rent'),
    close,
    /** True while any shared popup is open: pause the world's controls. */
    busy: !!panel || !!shop || !!ride,
  };
}
