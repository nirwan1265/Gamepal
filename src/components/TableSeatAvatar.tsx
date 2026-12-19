import { Image, StyleSheet, View } from 'react-native';
import { Portrait } from '@/src/character/Stage';
import { useAvatars } from './AvatarProfile';

const seatColors = ['#224C43', '#683C31', '#34526D', '#584266', '#66622D'];

export function TableSeatAvatar({ seat, active, seen = false, compact = false }: {
  seat: number; active?: boolean; seen?: boolean; compact?: boolean;
}) {
  const { avatarForSeat } = useAvatars();
  return <View style={[styles.avatar, compact && styles.compact, { backgroundColor: seatColors[seat % seatColors.length] }, active && styles.active]}>
    {seat === 0
      ? <View style={styles.player}><Portrait still /></View>
      : <Image source={avatarForSeat(seat).image} style={styles.player} />}
    {seen && <View accessible accessibilityLabel="Maal seen" style={styles.seen}>
      <Image source={require('../../assets/icons/seen.png')} style={styles.eye} />
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  avatar: { width: 48, height: 48, borderRadius: 24, borderColor: '#A5BB9F', borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginTop: 7, overflow: 'visible' },
  compact: { width: 40, height: 40, borderRadius: 20, marginTop: 0 },
  active: { borderColor: '#F3CB7B', borderWidth: 3 },
  player: { overflow: 'hidden', width: '100%', height: '100%', borderRadius: 24 },
  seen: { position: 'absolute', right: -9, top: -9, borderRadius: 12, padding: 3, backgroundColor: '#805427', borderColor: '#FFF0B6', borderWidth: 1 },
  eye: { width: 15, height: 15 },
});
