// A new level, and everything that opens with it.
import { Text, View } from 'react-native';
import { land } from '../grid';
import { opensAt } from './levels';
import { Btn, Icon, Window, s } from './parts';

export function LevelUp({ level, close }: { level: number; close: () => void }) {
  const fresh = opensAt(level);
  const plots = land.filter((p) => p.level === level && p.cost).length;
  return (
    <Window title={'Level ' + level + '!'} icon="star" close={close} tools={<Btn bright title="Back to the farm" onPress={close} />}>
      <Text style={s.text}>{fresh.length || plots ? 'New on your farm:' : 'Well done! You can put down more beds.'}</Text>
      <View style={s.wrap}>
        {!!plots && <Tile id="field" name="New land" />}
        {fresh.map((f) => <Tile key={f.id} {...f} />)}
      </View>
    </Window>
  );
}
const Tile = ({ id, name }: { id: string; name: string }) => (
  <View style={[s.card, { width: 100 }]}>
    <Icon id={id} size={58} />
    <Text numberOfLines={2} style={[s.name, { fontSize: 13 }]}>{name}</Text>
  </View>
);
