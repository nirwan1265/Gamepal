import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { cardSizes, type CardSize } from './cardSizes';

export const tableBackgrounds = {
  mountains: { label: 'Mountains', image: require('../../assets/backgrounds/mountains.jpg') },
  ocean: { label: 'Ocean', image: require('../../assets/backgrounds/ocean.jpg') },
} as const;

export const dealers = {
  navy: { label: 'Navy', idle: require('../../assets/dealers/navy-idle.png'), deal: require('../../assets/dealers/navy-deal.png') },
  burgundy: { label: 'Burgundy', idle: require('../../assets/dealers/burgundy-idle.png'), deal: require('../../assets/dealers/burgundy-deal.png') },
} as const;

type Dealer = keyof typeof dealers;
const dealerKey = 'gamepal.table.dealer';
type Theme = keyof typeof tableBackgrounds;
const preferenceKey = 'gamepal.table.background';
const sizeKey = 'gamepal.table.cardSize';
const SceneryContext = createContext({
  theme: 'mountains' as Theme,
  loading: true,
  dealer: 'navy' as Dealer,
  selectDealer: (_dealer: Dealer) => {},
  cardSize: 'Medium' as CardSize,
  selectCardSize: (_size: CardSize) => {},
  selectTheme: (_theme: Theme) => {},
});

export function TableSceneryProvider({ children }: { children: ReactNode }) {
  const [dealer, setDealer] = useState<Dealer>('navy');
  const [theme, setTheme] = useState<Theme>('mountains');
  const [cardSize, setCardSize] = useState<CardSize>('Medium');
  const writes = useRef(Promise.resolve());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    Promise.all([AsyncStorage.getItem(preferenceKey), AsyncStorage.getItem(sizeKey), AsyncStorage.getItem(dealerKey)]).then(([value, size, host]) => {
      if (!mounted) return;
      if (value && Object.hasOwn(tableBackgrounds, value)) setTheme(value as Theme);
      if (host && Object.hasOwn(dealers, host)) setDealer(host as Dealer);
      if (size && Object.hasOwn(cardSizes, size)) setCardSize(size as CardSize);
    }).catch(() => {}).finally(() => {
      if (mounted) setLoading(false);
    });
    return () => { mounted = false; };
  }, []);

  function save(key: string, value: string) {
    writes.current = writes.current.then(() => AsyncStorage.setItem(key, value)).catch(() => {});
  }

  return <SceneryContext.Provider value={{
    theme, loading, cardSize, dealer,
    selectDealer: value => { setDealer(value); save(dealerKey, value); },
    selectTheme: value => { setTheme(value); save(preferenceKey, value); },
    selectCardSize: size => { setCardSize(size); save(sizeKey, size); },
  }}>{children}</SceneryContext.Provider>;
}

export function useTableScenery() {
  return useContext(SceneryContext);
}

export function useCardSizes() {
  return cardSizes[useTableScenery().cardSize];
}

export function TableScenery() {
  const { theme } = useTableScenery();
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    <Image source={tableBackgrounds[theme].image} resizeMode="cover" style={styles.image} />
    <View style={styles.scrim} />
  </View>;
}

const styles = StyleSheet.create({
  image: { width: '100%', height: '100%' },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: '#11282066' },
});
