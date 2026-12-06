import { Image, StyleSheet, View } from 'react-native';

const seatColors = ['#224C43', '#683C31', '#34526D', '#584266', '#66622D'];

export function TableSeatAvatar({ seat, active, seen = false, compact = false, large = false }: {
  seat: number; active?: boolean; seen?: boolean; compact?: boolean; large?: boolean;
}) {
  return <View style={[styles.avatar, compact && styles.compact, large && (compact ? styles.medium : styles.large), { backgroundColor: seatColors[seat % seatColors.length] }, active && styles.active]}>
    <Image source={require('../../assets/icons/player.png')} style={large && !compact ? styles.largePlayer : compact && !large ? styles.smallPlayer : styles.player} />
    {seen && <View accessible accessibilityLabel="Maal seen" style={styles.seen}>
      <Image source={require('../../assets/icons/seen.png')} style={styles.eye} />
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  avatar: { width: 37, height: 37, borderRadius: 19, borderColor: '#A5BB9F', borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginTop: 7 },
  compact: { width: 31, height: 31, marginTop: 0 },
  medium: { width: 38, height: 38, borderRadius: 19 },
  large: { width: 46, height: 46, borderRadius: 23, marginTop: 0 },
  active: { borderColor: '#F3CB7B', borderWidth: 3 },
  player: { width: 26, height: 26 },
  smallPlayer: { width: 20, height: 20 },
  largePlayer: { width: 32, height: 32 },
  seen: { position: 'absolute', right: -9, top: -9, borderRadius: 12, padding: 3, backgroundColor: '#805427', borderColor: '#FFF0B6', borderWidth: 1 },
  eye: { width: 12, height: 12 },
});
