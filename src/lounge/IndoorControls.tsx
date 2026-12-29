import { useEffect, useRef, useState, type RefObject } from 'react';
import { type ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { Image, Text, View } from 'react-native';
import { useWallet } from '../arcade/WalletProvider';
import { Phone } from '../phone/Phone';
import { capture as snap, usePhotos } from '../phone/photos';
import { Button, ui } from '../casino/controls';
import { useCameraLock } from '../components/CameraLock';
import { WorldZoom } from '../components/WorldZoom';
import { Shortcut } from './Dusk';
import { RentalPanel } from './RentalPanel';
import { useRental } from './useRental';
import { vehicles } from './rentals';
import { indoorStep, type IndoorPose } from './indoor';

/** `place` labels the phone and photos taken here. */
export function useIndoor(pos: RefObject<IndoorPose>, tilt: number, place = 'Gamepal') {
  const lock = useCameraLock(),
    zoom = useRef(1);
  const { rental, remaining } = useRental();
  const [mounted, mount] = useState(false);
  const [panel, open] = useState<'rent' | 'emote' | 'photo' | 'phone'>();
  const gallery = usePhotos();
  const { wallet } = useWallet();
  const [photo, setPhoto] = useState('');
  const capture = useRef(false);
  const bike = mounted && rental && !vehicles[rental.model].motor ? rental.model : undefined;
  const active = useRef(bike);
  useEffect(() => {
    active.current = bike;
    if (!bike) mount(false);
  }, [bike]);
  const step = (
    x: number,
    z: number,
    dt: number,
    speed: number,
    clear: (x: number, z: number) => boolean,
  ) => {
    const p = pos.current;
    p.bike = active.current;
    p.distanceScale = zoom.current;
    if ((p.time ?? 0) > 3) p.emote = undefined;
    return indoorStep(p, x, z, dt, speed, clear, lock.enabled.current, lock.dragging.current, tilt);
  };
  function captureFrame(gl: GL) {
    if (!capture.current) return;
    capture.current = false;
    // Every photo also goes to the phone's Gallery.
    snap(gl).then((uri) => {
      if (uri) gallery.add({ uri, place, at: Date.now() });
      setPhoto(uri ?? '');
      open('photo');
    });
  }
  const close = () => {
    setPhoto('');
    open(undefined);
  };
  const controls = (label: string, guide: () => void) => (
    <View style={[ui.row, { justifyContent: 'flex-start' }]}>
      <Shortcut icon="map" label={label} onPress={guide} />
      <Shortcut
        icon="cycle"
        label={
          bike
            ? 'Dismount'
            : rental && !vehicles[rental.model].motor
              ? 'Ride ' + vehicles[rental.model].name
              : 'Cycle rental'
        }
        onLongPress={() => open('rent')}
        onPress={() => (rental && !vehicles[rental.model].motor ? mount(!bike) : open('rent'))}
      />
      <Shortcut icon="emote" label="Emotes" onPress={() => open('emote')} />
      <Shortcut
        icon="camera"
        label="Take photo"
        onPress={() => {
          capture.current = true;
        }}
      />
    </View>
  );
  const openPhone = () => open('phone');
  const overlay = panel === 'phone' ? (
    <Phone
      close={close}
      coins={wallet.coins}
      place={place}
      camera={() => {
        close();
        capture.current = true;
      }}
      photos={gallery.photos}
      remove={gallery.remove}
    />
  ) : panel && (
    <View style={ui.cover}>
      <View style={[ui.panel, panel === 'photo' && { height: '100%' }]} accessibilityViewIsModal>
        <View style={ui.head}>
          <Text style={ui.title}>
            {panel === 'rent' ? 'Cycle rental' : panel === 'photo' ? 'Photo' : 'Emotes'}
          </Text>
          <Button title="Close" onPress={close} />
        </View>
        {panel === 'rent' ? (
          <RentalPanel
            scroll
            footpath
            rental={rental}
            remaining={remaining}
            riding={!!bike}
            mount={(on) => {
              mount(on);
              close();
            }}
          />
        ) : panel === 'photo' ? (
          photo ? (
            <>
              <Image source={{ uri: photo }} resizeMode="contain" style={{ flex: 1 }} />
              <Text style={ui.sub}>Saved to your phone’s Gallery</Text>
            </>
          ) : (
            <Text style={ui.text}>Couldn’t capture this view</Text>
          )
        ) : (
          <>
            <View style={ui.row}>
              {['Namaste', 'Wave', 'Salute', 'Dance'].map((name) => (
                <Button
                  key={name}
                  title={name}
                  onPress={() => {
                    mount(false);
                    pos.current.emote = name;
                    pos.current.time = 0;
                    close();
                  }}
                />
              ))}
            </View>
            {bike && <Text style={ui.sub}>You’ll dismount to perform an emote.</Text>}
          </>
        )}
      </View>
    </View>
  );
  const camera = (
    <WorldZoom
      zoom={zoom}
      reset={() => {
        pos.current.angle = pos.current.yaw - Math.PI;
        pos.current.tilt = tilt;
      }}
    />
  );
  const release = () => {
    lock.dragging.current = false;
  };
  return { step, lock, controls, overlay, camera, capture, captureFrame, release, openPhone };
}
