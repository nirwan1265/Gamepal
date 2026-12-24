import { useImperativeHandle, useState, type Ref } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { area, items, location } from '../../games/football/frenzy';
import type { Match } from '../../games/football/engine';
import pitch from '../../games/football/pitch.json';
import { layout, projectX } from './camera';

type Field = ReturnType<typeof layout>;
export function FrenzyField({ game, field, reduced, paint }: {
  game: Match; field: Field; reduced: boolean; paint: Ref<(frame: number) => void>;
}) {
  const [, setFrame] = useState(0);
  useImperativeHandle(paint, () => setFrame, []);
  const { frenzy, players } = game;
  const size = Math.max(24, field.unit * 1.75);
  const time = reduced ? 0 : game.time;
  const at = (x: number, z: number) => ({
    left: (0.5 + projectX(x, z)) * field.width,
    top: field.ground + z * field.height * pitch.depthScale / pitch.height,
  });
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    {frenzy.effects.map((effect, i) => {
      const pos = location(effect);
      const radius = area(effect.item) * field.unit;
      const flight = effect.age < effect.travel;
      return <View key={i} style={StyleSheet.absoluteFill}>
        <View style={[styles.anchor, at(effect.x, effect.z)]}>
          <View style={[styles.zone, { width: radius * 2, height: radius * 1.32,
            backgroundColor: flight ? '#ff512833' : '#67eeff60', borderColor: flight ? '#ffda5a' : '#a8fbff' }]} />
        </View>
        <View style={[styles.anchor, at(pos.x, pos.z)]}>
          <Text style={{ fontSize: size * 1.35, transform: [{ translateY: -field.unit * (pos.height + 0.8) },
            { rotate: (flight && !reduced ? effect.age * 1080 : Math.sin(time * 12) * 10) + 'deg' }] }}>{items[effect.item][0]}</Text>
        </View>
      </View>;
    })}
    {players.map(p => {
      const effect = p.affliction ?? p.boost;
      if (p.bench || (!effect && !p.immune)) return null;
      return <View key={p.id} style={[styles.anchor, at(p.x, p.z)]}>
        <Text style={{ fontSize: size * (effect?.item === 'Chicken' ? 1.55 : 0.85),
          transform: [{ translateY: -field.unit * (effect?.item === 'Chicken' ? 1 : 4.2) }] }}>
          {effect ? items[effect.item][0] : '🛡️'}
        </Text>
      </View>;
    })}
  </View>;
}

const styles = StyleSheet.create({
  anchor: { position: 'absolute', width: 0, height: 0, alignItems: 'center', justifyContent: 'center' },
  shadow: { position: 'absolute', backgroundColor: '#13103277', borderRadius: 99 },
  zone: { position: 'absolute', borderWidth: 2, borderRadius: 200 },
});
