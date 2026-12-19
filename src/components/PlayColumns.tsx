import { createContext, useLayoutEffect, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { useNavigation, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TableAction } from './TableAction';

export const CompactCardControls = createContext(false);
export const CardHandRailHeight = createContext(0);

export function useWidePlay() {
  const { width, height } = useWindowDimensions();
  const { left, right, top, bottom } = useSafeAreaInsets();
  const wide = width > height && width >= 520;
  return {
    wide, availableWidth: width - left - right, availableHeight: height - top - bottom,
    short: wide && height - bottom < 355,
    boardSize: Math.max(230, Math.min(560, height - bottom - 88)),
  };
}

export function PlayColumns({ board, hand, children, contentStyle, locked, square, controlsRef, cardTable, dealing,
  railStart, railEnd, wagerPanel, railStatus, railWidth = 56, menuLabel = 'Options', menuHint = 'Table controls', controlsKey }: {
  board?: ReactNode;
  hand?: ReactNode;
  children: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  locked?: boolean;
  square?: boolean;
  controlsRef?: Ref<ComponentRef<typeof ScrollView>>;
  cardTable?: boolean;
  dealing?: boolean;
  railStart?: ReactNode;
  railEnd?: ReactNode;
  wagerPanel?: ReactNode;
  railStatus?: string;
  railWidth?: number;
  menuLabel?: string;
  menuHint?: string;
  controlsKey?: string | number;
}) {
  const { wide, availableWidth, availableHeight } = useWidePlay();
  const { top } = useSafeAreaInsets();
  const navigation = useNavigation();
  const router = useRouter();
  const floatingControls = !!cardTable && wide && !!board && !!hand;
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [railHeight, setRailHeight] = useState(65);
  useLayoutEffect(() => setDrawerOpen(false), [controlsKey, floatingControls, dealing]);
  useLayoutEffect(() => {
    if (!floatingControls) return;
    navigation.setOptions({ headerShown: false });
    return () => navigation.setOptions({ headerShown: true });
  }, [floatingControls, navigation]);

  if (floatingControls) {
    // Leave room for seven 44pt card targets in each short Call Break row.
    // Center cards over the lower rail, leaving the action buttons at the edge.
    const handLift = Math.min(76, Math.round(availableHeight * .083));
    const sideWidth = railWidth >= 90
      ? Math.max(railWidth, availableWidth >= 1100 ? 216 : availableWidth >= 760 ? 172 : 0)
      : Math.max(railWidth, Math.min(118, availableWidth * .125));
    const wagerWidth = Math.min(456, Math.max(226, availableWidth * .39));
    const chipWidth = Math.min(wagerWidth, Math.max(82, availableWidth * .96 - wagerWidth - 270));
    const menu = <TableAction rail label={drawerOpen ? 'Close' : menuLabel} hint={drawerOpen ? 'Close table controls' : menuHint}
      expanded={drawerOpen} active={drawerOpen} onPress={() => setDrawerOpen(open => !open)} />;
    return <View style={[styles.layout, styles.fullCardLayout, { paddingTop: top }]}>
      <CardHandRailHeight.Provider value={railHeight}>
        <View style={styles.cardSurface}>{board}</View>
        {!dealing && <View pointerEvents="box-none" style={[styles.handRail, !!wagerPanel && styles.wagerRail]} testID="card-hand-rail"
          onLayout={event => setRailHeight(event.nativeEvent.layout.height)}>
          <View pointerEvents="box-none" style={[styles.railSide, { width: wagerPanel ? chipWidth : sideWidth }]}>
            {railStart}
            {!!wagerPanel && menu}
          </View>
          <View pointerEvents="box-none" style={[styles.railHand, { marginBottom: handLift }]}>{hand}</View>
          <View pointerEvents="box-none" style={[styles.railSide, styles.railEnd, { width: wagerPanel ? wagerWidth : sideWidth }]}>
            {wagerPanel || <>{railEnd}{menu}</>}
          </View>
        </View>}
      </CardHandRailHeight.Provider>
      {!dealing && !!railStatus && !drawerOpen && <View pointerEvents="none" style={[styles.railStatusPosition, { bottom: 4 }]}>
        <Text accessibilityLiveRegion="polite" numberOfLines={2} style={styles.railStatus}>{railStatus}</Text>
      </View>}
      {!dealing && <View pointerEvents="box-none" style={[styles.drawer, { top: top + 48, bottom: railHeight + 12 }, !drawerOpen && styles.hidden]} testID="card-table-controls">
        <ScrollView ref={controlsRef} keyboardShouldPersistTaps="handled" scrollEnabled={!locked} style={styles.drawerPanel} contentContainerStyle={contentStyle}>
          <CompactCardControls.Provider value>{children}</CompactCardControls.Provider>
        </ScrollView>
      </View>}
      <View pointerEvents="box-none" style={[styles.tableControls, { top: top + 2 }]}>
        <TableAction iconOnly icon="‹" label="Back" hint="Back to games" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />
        <TableAction iconOnly icon={'⚙\uFE0E'} label="Settings" hint="Game settings" onPress={() => router.push('/settings')} />
      </View>
    </View>;
  }

  const boardStyle = [styles.board, wide && (square ? styles.square : styles.wideBoard)];
  const fullWidthHand = wide && Boolean(board && hand);
  const inlineHand = !wide && Boolean(board && hand);
  const table = board && <ScrollView scrollEnabled={!locked} style={inlineHand ? styles.controls : boardStyle}
    contentContainerStyle={[styles.surface, wide && styles.wideSurface]}>{board}</ScrollView>;
  return <View style={styles.layout}>
    <View style={[styles.columns, wide && Boolean(board) && styles.wide]}>
      {inlineHand ? <View style={boardStyle}>{table}{!dealing && hand}</View> : table}
      {!dealing && <ScrollView ref={controlsRef} keyboardShouldPersistTaps="handled" scrollEnabled={!locked} style={styles.controls}
        contentContainerStyle={contentStyle}>{children}</ScrollView>}
    </View>
    {!dealing && fullWidthHand && <View style={styles.bottomHand}>{hand}</View>}
  </View>;
}

const styles = StyleSheet.create({
  layout: { flex: 1, minHeight: 0, width: '100%', maxWidth: 1220, alignSelf: 'center' },
  columns: { flex: 1, minHeight: 0 },
  wide: { flexDirection: 'row', padding: 8, gap: 8 },
  bottomHand: { paddingHorizontal: 8, paddingBottom: 8 },
  board: { flexGrow: 0, flexShrink: 1, maxHeight: '72%' },
  wideBoard: { flexGrow: 2.2, flexBasis: 0, minWidth: 0, maxHeight: '100%' },
  square: { flexGrow: 1, flexBasis: 0, minWidth: 0, maxHeight: '100%' },
  surface: { padding: 8 },
  wideSurface: { flexGrow: 1, padding: 0, justifyContent: 'center' },
  controls: { flex: 1, minHeight: 0, minWidth: 0 },
  fullCardLayout: { maxWidth: '100%' },
  cardSurface: { flex: 1, minHeight: 0, paddingHorizontal: 3, paddingTop: 3 },
  handRail: { position: 'absolute', bottom: 4, left: '4%', right: '4%', flexDirection: 'row', alignItems: 'flex-end', gap: 3, zIndex: 8 },
  wagerRail: { left: '1.5%', right: '1.5%', alignItems: 'center' },
  railHand: { flex: 1, minWidth: 0 },
  railSide: { flexShrink: 0, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 5 },
  railEnd: { justifyContent: 'flex-end' },
  drawer: { position: 'absolute', left: '12%', right: '12%', zIndex: 12, justifyContent: 'center', alignItems: 'center' },
  drawerPanel: { flexGrow: 0, flexShrink: 1, width: '100%', maxWidth: 620,
    padding: 3, borderRadius: 12, borderWidth: 1, borderColor: '#AD8A58', backgroundColor: '#32246D' },
  hidden: { display: 'none' },
  railStatusPosition: { position: 'absolute', left: '24%', right: '24%', alignItems: 'center', zIndex: 7 },
  railStatus: { color: '#FFF4D5', backgroundColor: '#32246D', fontSize: 13, fontWeight: '700',
    paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6, overflow: 'hidden', textAlign: 'center' },
  tableControls: { position: 'absolute', left: 7, right: 7, flexDirection: 'row', justifyContent: 'space-between', zIndex: 9 },
});
