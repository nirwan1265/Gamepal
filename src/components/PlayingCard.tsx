import { usePickupRefs } from './DeckStage';
import { CardBackArt } from '@/src/components/CardBackArt';
import { useEffect, useRef, createContext, useContext, type ComponentRef, type Ref } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import type { MarriageCard } from '@/src/games/marriage/deck';

import { cardSizes, type CardSize } from './cardSizes';
import { useCardSizes } from './TableScenery';

export const suitSymbols = { clubs: '♣', diamonds: '♦', hearts: '♥', spades: '♠' } as const;
type Nudge = (direction: -1 | 1) => void;
export const CardFanContext = createContext<{ advance?: number; nudge?: Nudge } | undefined>(undefined);

type Props = {
  card?: MarriageCard;
  pickupAngle?: number;
  pickupSeat?: number;
  cardRef?: Ref<ComponentRef<typeof View>>;
  faceDown?: boolean;
  compact?: boolean;
  dense?: boolean;
  short?: boolean;
  mini?: boolean;
  previewSize?: CardSize;
  selected?: boolean;
  highlighted?: boolean;
  drawHint?: boolean;
  dropTarget?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  onReorder?: (direction: -1 | 1) => void;
  label?: string;
};

export const cardReorderActions = [{ name: 'earlier', label: 'Move earlier' }, { name: 'later', label: 'Move later' }];

export function PlayingCard({ card, pickupAngle, pickupSeat, cardRef, faceDown, compact, dense, short, mini, previewSize, selected, highlighted, drawHint, dropTarget, disabled, onPress, onReorder, label }: Props) {
  const glow = useRef<Animated.Value | null>(null);
  if (drawHint && !glow.current) glow.current = new Animated.Value(0);
  useEffect(() => {
    if (!glow.current) return;
    const fade = Animated.timing(glow.current, { toValue: drawHint ? 1 : 0, duration: 160, useNativeDriver: Platform.OS !== 'web' });
    fade.start();
    return () => fade.stop();
  }, [drawHint]);
  const pickup = usePickupRefs();
  const fan = useContext(CardFanContext);
  const advance = fan?.advance;
  const nudge = onReorder ?? fan?.nudge;
  const muted = (advance !== undefined || short) && disabled;
  const isRed = card?.suit === 'diamonds' || card?.suit === 'hearts';
  const currentSizes = useCardSizes();
  const sizes = previewSize ? cardSizes[previewSize] : currentSizes;
  const size = mini ? sizes.mini : short ? sizes.short : dense ? sizes.dense : compact ? sizes.compact : sizes.regular;
  const faceWidth = short ? sizes.shortFaceWidth : size.width;
  // Keep the top index and suit visible along the uncovered edge of overlapping cards.
  const narrowFan = advance !== undefined && advance < faceWidth * 0.8;
  const exposed = Math.max(0, (advance ?? faceWidth) - 3);
  const rank = Math.max(9, Math.min(19, Math.round(size.height * .25), Math.floor(exposed / (card?.rank === '10' ? 1.4 : .9))));
  const suit = Math.max(11, Math.min(30, Math.round(size.height * .34), Math.floor(exposed * 1.25)));
  const rankStyle = { fontSize: rank, lineHeight: rank + 1 };
  const ink = muted ? isRed ? styles.mutedRed : styles.mutedInk : isRed && styles.red;

  return (
    <Pressable
      ref={cardRef}
      collapsable={cardRef ? false : undefined}
      accessibilityRole={onPress || nudge ? 'button' : undefined}
      accessibilityLabel={label ?? (card ? `${card.rank} of ${card.suit}` : 'Face-down card')}
      accessibilityActions={nudge ? cardReorderActions : undefined}
      onAccessibilityAction={nudge ? event => {
        const action = event.nativeEvent.actionName;
        if (action === 'earlier' || action === 'later') nudge(action === 'earlier' ? -1 : 1);
      } : undefined}
      disabled={(!onPress || disabled) && !nudge}
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => [size, styles.target, selected && !short && styles.raised, pressed && styles.pressed]}
    >
      <View pointerEvents="none" collapsable={pickup ? false : undefined}
        ref={pickup?.({ card: faceDown ? undefined : card, angle: pickupAngle, seat: pickupSeat,
          width: faceWidth, height: size.height, covers: faceDown && pickupSeat === undefined ? Infinity : 1 })} style={[
        styles.card, { width: faceWidth, height: size.height },
        faceDown && styles.cardBack,
        highlighted && styles.highlighted,
        selected && styles.selected,
        short && selected && styles.shortSelected,
        dropTarget && styles.dropTarget,
        disabled && (muted ? styles.fanDisabled : styles.disabled),
      ]}>
        {faceDown || !card ? (
          <CardBackArt><View style={styles.backInner}><Text style={[styles.backMark, size.height < 56 && styles.miniBackMark]}>G</Text></View></CardBackArt>
        ) : (
          <>
            <Text numberOfLines={1} maxFontSizeMultiplier={1.1} style={[styles.rank, styles.upperRank, rankStyle, ink,
              narrowFan && styles.fanRank]}>{card.rank}</Text>
            <Text maxFontSizeMultiplier={1.1} style={[styles.suit, { fontSize: suit, lineHeight: suit + 1 },
              narrowFan && styles.fanSuit, ink]}>{suitSymbols[card.suit]}</Text>
            <Text numberOfLines={1} maxFontSizeMultiplier={1.1} style={[styles.rank, rankStyle, styles.lowerRank, ink]}>{card.rank}</Text>
          </>
        )}
        {glow.current && <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, {
          opacity: glow.current, borderRadius: 6, borderWidth: 2, borderColor: '#ffda83', backgroundColor: '#ffe4a31a',
        }]} />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: { alignItems: 'center' },
  card: { backgroundColor: '#FFFDF8', borderRadius: 7, borderWidth: 1, borderColor: '#D7C9B2', justifyContent: 'center', shadowColor: '#101813', shadowOpacity: 0.16, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
  cardBack: { backgroundColor: '#A93831', borderColor: '#7A211D', overflow: 'hidden' },
  backInner: { margin: 5, flex: 1, borderWidth: 2, borderColor: '#F1C76A', borderRadius: 5, alignItems: 'center', justifyContent: 'center' },
  backMark: { color: '#FFF8EA', fontSize: 22, fontWeight: '900' },
  miniBackMark: { fontSize: 18 },
  rank: { position: 'absolute', color: '#17261F', fontWeight: '900', includeFontPadding: false },
  upperRank: { top: 1, left: 3 },
  lowerRank: { bottom: 1, right: 3, transform: [{ rotate: '180deg' }] },
  suit: { color: '#17261F', alignSelf: 'center', includeFontPadding: false },
  shortSelected: { borderWidth: 2 },
  fanRank: { left: 1 },
  fanSuit: { alignSelf: 'flex-start', marginLeft: 1 },
  fanDisabled: { backgroundColor: '#E5E0D6', borderColor: '#C6C0B4' },
  mutedInk: { color: '#625D54' },
  mutedRed: { color: '#865150' },
  red: { color: '#B4312D' },
  raised: { transform: [{ translateY: -8 }] },
  selected: { borderColor: '#D5A94E', borderWidth: 3 },
  highlighted: { borderColor: '#2B7BBB', borderWidth: 3, shadowColor: '#2B7BBB', shadowOpacity: 0.55, shadowRadius: 8, elevation: 7 },
  dropTarget: { borderColor: '#276B54', borderWidth: 3 },
  disabled: { opacity: 0.42 },
  pressed: { opacity: 0.75 },
});
