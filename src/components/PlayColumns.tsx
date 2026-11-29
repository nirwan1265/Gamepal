import type { ComponentRef, ReactNode, Ref } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function useWidePlay() {
  const { width, height } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const wide = width > height && width >= 520;
  return {
    wide,
    short: wide && height - bottom < 355,
    boardSize: Math.max(230, Math.min(560, height - bottom - 88)),
  };
}

export function PlayColumns({ board, hand, children, contentStyle, locked, square, controlsRef }: {
  board?: ReactNode;
  hand?: ReactNode;
  children: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  locked?: boolean;
  square?: boolean;
  controlsRef?: Ref<ComponentRef<typeof ScrollView>>;
}) {
  const { wide } = useWidePlay();
  const boardStyle = [styles.board, wide && (square ? styles.square : styles.wideBoard)];
  const fullWidthHand = wide && Boolean(board && hand);
  const inlineHand = !wide && Boolean(board && hand);
  const table = board && <ScrollView scrollEnabled={!locked} style={inlineHand ? styles.controls : boardStyle}
    contentContainerStyle={[styles.surface, wide && styles.wideSurface]}>{board}</ScrollView>;
  return <View style={styles.layout}>
    <View style={[styles.columns, wide && Boolean(board) && styles.wide]}>
      {inlineHand ? <View style={boardStyle}>{table}{hand}</View> : table}
      <ScrollView ref={controlsRef} keyboardShouldPersistTaps="handled" scrollEnabled={!locked} style={styles.controls}
        contentContainerStyle={contentStyle}>{children}</ScrollView>
    </View>
    {fullWidthHand && <View style={styles.bottomHand}>{hand}</View>}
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
});
