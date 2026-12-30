// Everything every world shares: the top bar, the bottom dock (places, bike, emotes, camera)
// and their popups (phone, shop, bike rental, emotes, photo). A world calls useWorld once,
// tells it what is special about the place, and renders `top`, `dock` and `overlays`.
// See docs/WORLDS.md.
import { useCallback, useState } from 'react';
import { Image, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useWallet } from '@/src/arcade/WalletProvider';
import { Shop } from '@/src/arcade/ShopModal';
import { Button, ui } from '@/src/casino/controls';
import type { Game } from '@/src/data/games';
import { Shortcut } from '@/src/lounge/Dusk';
import { RentalPanel } from '@/src/lounge/RentalPanel';
import { vehicles, type Vehicle } from '@/src/lounge/rentals';
import { useRental } from '@/src/lounge/useRental';
import type { Go } from '@/src/phone/ErrandActions';
import { FriendCalls } from '@/src/phone/FriendCalls';
import type { FriendName } from '@/src/phone/friends';
import { Phone, type App, type TaxiOption } from '@/src/phone/Phone';
import { shrink, usePhotos } from '@/src/phone/photos';
import type { TaxiKey } from '@/src/phone/taxi';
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
    /** Get on or off; the model is set when the rental panel picks a new bike. */
    toggle: (on: boolean, model?: Vehicle) => void;
    /** False when the current rental can't be ridden here (tapping opens the rental panel instead). */
    can?: boolean;
    /** Show motorbikes as footpath-restricted in the rental panel. */
    footpath?: boolean;
    /** Text shown in the rental panel instead of rentals, e.g. "Walk back to the street". */
    blocked?: string;
  };
  /** Take a photo now (the camera button and the phone's Camera app). Leave out for no camera.
   *  The world then calls `photo(uri)` with the picture. */
  snap?: () => void;
  /** Taxi stops on the phone (Kathmandu only). */
  taxis?: TaxiOption[];
  book?: (key: TaxiKey, fare: number) => void;
  /** Walk or take a taxi to a friend who is waiting (Kathmandu only). */
  go?: Go;
  /** True while something is going on that a friend's call should not interrupt, such as a race. */
  noCalls?: boolean;
};

export function useWorld(o: WorldOptions) {
  const { width } = useWindowDimensions();
  const { wallet } = useWallet();
  const { rental, remaining } = useRental();
  const gallery = usePhotos();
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
  const close = () => open(undefined);
  const openPhone = (first: App = 'home') => {
    setApp(first);
    show('phone');
  };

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

  const ride = o.ride;
  const dock = (extra?: React.ReactNode) => (
    <>
      {o.places && <Shortcut icon="map" label={o.places.label ?? 'Places'} onPress={o.places.open} />}
      {ride && (
        <Shortcut
          icon="cycle"
          label={ride.riding ? 'Dismount' : rental ? 'Ride ' + vehicles[rental.model].name : 'Cycle rental'}
          onLongPress={() => show('rent')}
          onPress={() => (rental && ride.can !== false ? ride.toggle(!ride.riding) : show('rent'))}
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
        hold={!!panel || !!shop || !!o.noCalls}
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
          taxis={o.taxis}
          book={o.book}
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
        ride &&
        card(
          'Cycle rental',
          ride.blocked ? (
            <Text style={ui.text}>{ride.blocked}</Text>
          ) : (
            <RentalPanel
              scroll
              footpath={ride.footpath}
              rental={rental}
              remaining={remaining}
              riding={ride.riding}
              mount={(on, model) => {
                ride.toggle(on, model);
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
    busy: !!panel || !!shop,
  };
}
