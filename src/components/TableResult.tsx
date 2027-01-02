import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { target } from '../tutorial/targets';
import { CardBackArt } from './CardBackArt';
import { celebrations } from '../character/tableCast';
import { useAvatars } from './AvatarProfile';
import { useWayBack } from '../world/wayBack';
import { TableSeatAvatar } from './TableSeatAvatar';

const stars = Array.from({ length: 12 }, (_, index) => {
  const angle = 2 * Math.PI * index / 12;
  return {
    x: Math.cos(angle) * (index % 2 ? 188 : 156),
    y: Math.sin(angle) * (index % 2 ? 102 : 82),
    size: index % 3 === 0 ? 25 : 16,
  };
});

export function TableShowdown({ children, label = 'Showdown' }: { children: ReactNode; label?: string }) {
  return <View style={styles.overlay} role="dialog" aria-modal accessibilityLabel={label} accessibilityViewIsModal testID="table-showdown-overlay">
    <View pointerEvents="none" style={styles.scrim} />
    <ScrollView style={styles.scroll} contentContainerStyle={styles.center}>
      <View style={[styles.sheet, styles.content]}>{children}</View>
    </ScrollView>
  </View>;
}

export function TableResult({ children, leave, pickup, summary, winnerHand, winnerSeat, castWinner, celebrate = true, surface = 'table' }: {
  children: ReactNode;
  /** The "Back to Kathmandu" button: `menu.leave` when the match is over, `menu.requestHome` (asks first) between deals. */
  leave?: () => void;
  castWinner?: boolean;
  summary?: string;
  winnerHand?: ReactNode;
  pickup?: () => void;
  winnerSeat?: number;
  celebrate?: boolean;
  surface?: 'table' | 'board';
}) {
  const { avatarForSeat } = useAvatars();
  const { place } = useWayBack();
  const winner = castWinner && winnerSeat ? avatarForSeat(winnerSeat).label : undefined;
  const gesture = winner && celebrate ? winner + ' ' + celebrations[winner] : undefined;
  const [open, setOpen] = useState(!pickup);
  const [progress] = useState(() => new Animated.Value(1));
  const [burst, setBurst] = useState(false);
  const [played, setPlayed] = useState(false);
  const { height, width } = useWindowDimensions();
  const spread = Math.min(width / 440, height / 300, 1);

  useEffect(() => {
    if (played || !celebrate) return;
    let active = true;
    let animation: Animated.CompositeAnimation | undefined;
    void AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (!active) return;
      if (reduced) { setPlayed(true); return; }
      progress.setValue(0);
      setBurst(true);
      animation = Animated.timing(progress, {
        toValue: 1, duration: 760, easing: Easing.out(Easing.cubic), useNativeDriver: true,
      });
      animation.start(({ finished }) => {
        if (active && finished) { setBurst(false); setPlayed(true); }
      });
    }).catch(() => {});
    return () => {
      active = false;
      animation?.stop();
    };
  }, [celebrate, played, progress]);

  const back = leave && <Pressable ref={target('result back')} accessibilityRole="button" onPress={leave} style={[styles.button, styles.leave]}>
    <Text style={[styles.buttonText, { color: '#fff9ec' }]}>Back to {place}</Text>
  </Pressable>;

  if (!open) {
    const actions = <>
    {pickup && <Pressable accessibilityRole="button" accessibilityLabel="Pick up cards" onPress={pickup}
      style={[styles.button, styles.pickup, { marginLeft: 0 }]}>
      <View style={styles.fan}>
        {[-1, 0, 1].map(i => <View key={i} style={[styles.back, { left: 7 + 5 * i, transform: [{ rotate: i * 14 + 'deg' }] }]}>
          <CardBackArt />
        </View>)}
      </View>
      <Text style={styles.buttonText}>Pick up cards</Text>
    </Pressable>}
    <Pressable accessibilityRole="button" onPress={() => setOpen(true)} style={[styles.button, !!pickup && { marginLeft: 0 }]}>
      <Text style={styles.buttonText}>{pickup ? 'Scores' : 'Show results'}</Text>
    </Pressable>
    {back}
    </>;
    if (winnerHand && winnerSeat !== undefined) return <View style={[styles.overlay, styles.winnerCenter]}>
      <View pointerEvents="none" style={styles.scrim}/>
      <View style={styles.winnerSheet}>
        <TableSeatAvatar seat={winnerSeat} active/>
        <Text accessibilityRole="header" style={styles.winnerName}>{summary}</Text>
        <ScrollView style={{flexShrink:1, alignSelf:'stretch'}} contentContainerStyle={{paddingVertical:4}}>
          {winnerHand}
        </ScrollView>
        <View style={styles.winnerActions}>{actions}</View>
      </View>
    </View>;
    return <View pointerEvents="box-none" style={[styles.reopen, !!pickup && { top: 8, left: 52, right: 52, flexWrap: 'wrap', justifyContent: 'center' }]}>
      {gesture && <Text style={styles.summary}>{gesture}</Text>}
      {summary && <Text numberOfLines={2} style={styles.summary}>{summary}</Text>}
      {actions}
    </View>;
  }

  return <View style={styles.overlay} role="dialog" aria-modal accessibilityLabel="Game results" accessibilityViewIsModal testID="table-result-overlay">
    <View pointerEvents="none" style={styles.scrim} />
    <ScrollView style={styles.scroll} contentContainerStyle={styles.center} keyboardShouldPersistTaps="handled">
      <Animated.View style={[styles.sheet, width > height && styles.landscapeSheet, burst && {
        opacity: progress.interpolate({ inputRange: [0, 0.32, 1], outputRange: [0.75, 1, 1] }),
        transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
      }]}>
        <View style={styles.bar}>
          {gesture && <Text style={styles.gesture}>{gesture}</Text>}
          {winnerSeat !== undefined && <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <TableSeatAvatar seat={winnerSeat} active compact />
          </View>}
          <View style={styles.barActions}>
            <Pressable accessibilityRole="button" style={[styles.button, { marginLeft: 0 }]} onPress={() => setOpen(false)}>
              <Text style={styles.buttonText}>View {surface}</Text>
            </Pressable>
            {back}
          </View>
        </View>
        <View style={styles.content}>{children}</View>
      </Animated.View>
    </ScrollView>
    {burst && <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.burst} testID="result-star-burst">
      {stars.map((star, index) => <Animated.Text key={index} style={[styles.star, {
        fontSize: star.size * spread,
        color: index % 3 === 0 ? '#FFF7DC' : '#FFD478',
        opacity: progress.interpolate({ inputRange: [0, 0.18, 0.7, 1], outputRange: [0, 1, 0.85, 0] }),
        transform: [
          { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [star.x * 0.26 * spread, star.x * spread] }) },
          { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [star.y * 0.26 * spread, star.y * spread] }) },
        ],
      }]}>{index % 3 === 0 ? '★' : '✦'}</Animated.Text>)}
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  winnerCenter: { alignItems: 'center', justifyContent: 'center', padding: 8 },
  winnerSheet: { maxHeight: '96%', width: '94%', maxWidth: 760, alignItems: 'center', padding: 10, gap: 4,
    backgroundColor: '#211944', borderWidth: 2, borderColor: '#dfb763', borderRadius: 18 },
  winnerName: { color: '#fff0bf', fontSize: 20, fontWeight: '900' },
  winnerActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, alignItems: 'center' },
  overlay: { ...StyleSheet.absoluteFill, zIndex: 40, elevation: 25 },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(10, 21, 17, 0.52)' },
  scroll: { flex: 1 },
  center: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 8 },
  sheet: { width: '94%', maxWidth: 740, backgroundColor: '#1D134A', borderColor: '#E1B764', borderWidth: 1, borderRadius: 17, padding: 8, gap: 5 },
  landscapeSheet: { width: '84%' },
  bar: { minHeight: 44, paddingHorizontal: 3, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  content: { gap: 8 },
  button: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 13, marginLeft: 'auto', borderRadius: 10, backgroundColor: '#F2E5C6' },
  buttonText: { color: '#203A2F', fontSize: 13, fontWeight: '900' },
  leave: { marginLeft: 0, backgroundColor: '#A42C42' },
  gesture: { color: '#fff5d2', flexShrink: 1 },
  barActions: { marginLeft: 'auto', flexShrink: 1, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 6 },
  pickup: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFCF52' },
  fan: { width: 32, height: 26 },
  back: { position: 'absolute', width: 18, height: 26, borderRadius: 3, overflow: 'hidden',
    backgroundColor: '#922038', borderWidth: 1.5, borderColor: '#FFF7E4' },
  summary: { alignSelf: 'center', color: '#fff5d2', backgroundColor: '#211a54', padding: 8, borderRadius: 10, fontWeight: '900' },
  reopen: { flexDirection: 'row', gap: 6, position: 'absolute', right: 10, top: 8, zIndex: 40, elevation: 25 },
  burst: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  star: { position: 'absolute', textShadowColor: '#8A6127', textShadowRadius: 5 },
});
