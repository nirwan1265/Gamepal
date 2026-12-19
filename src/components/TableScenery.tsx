import { useSaveStore } from '@/src/account/AccountProvider';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { cardSizes, type CardSize } from './cardSizes';

export const tableBackgrounds = {
  mountains: { label: 'Mountains', image: require('../../assets/backgrounds/mountains.jpg') },
  ocean: { label: 'Ocean', image: require('../../assets/backgrounds/ocean.jpg') },
} as const;

export const dealers = {
  violet: { label: 'Violet', idle: require('../../assets/dealers/violet-idle.png'), deal: require('../../assets/dealers/violet-deal.png') },
  navy: { label: 'Navy', idle: require('../../assets/dealers/navy-idle.png'), deal: require('../../assets/dealers/navy-deal.png') },
  burgundy: { label: 'Burgundy', idle: require('../../assets/dealers/burgundy-idle.png'), deal: require('../../assets/dealers/burgundy-deal.png') },
} as const;

export const tableDesigns = {
  maple: {
    label: 'Classic Maple', shape: 'classic', seat: '#103E38',
    image: require('../../assets/tables/maple.png'), preview: require('../../assets/tables/maple-preview.png'),
  },
  walnut: {
    label: 'Walnut Hex', shape: 'hex', seat: '#491528',
    image: require('../../assets/tables/walnut.png'), preview: require('../../assets/tables/walnut-preview.png'),
  },
  prism: {
    label: 'Prism Hex', shape: 'hex', seat: '#221A55',
    image: require('../../assets/tables/prism.png'), preview: require('../../assets/tables/prism-preview.png'),
  },
  onyx: {
    label: 'Black Onyx', shape: 'oval', seat: '#16171C',
    image: require('../../assets/tables/onyx.png'), preview: require('../../assets/tables/onyx-preview.png'),
  },
  forest: {
    label: 'Moonlit Pines', shape: 'classic', seat: '#0B3543',
    image: require('../../assets/tables/forest.png'), preview: require('../../assets/tables/forest-preview.png'),
  },
  jazz: {
    label: 'Neon Jazz', shape: 'oval', seat: '#351447',
    image: require('../../assets/tables/jazz.png'), preview: require('../../assets/tables/jazz-preview.png'),
  },
  summit: {
    label: 'Himalaya', shape: 'hex', seat: '#152E5F',
    image: require('../../assets/tables/summit.png'), preview: require('../../assets/tables/summit-preview.png'),
  },
  lotus: {
    label: 'Koi Garden', shape: 'classic', seat: '#11365C',
    image: require('../../assets/tables/lotus.png'), preview: require('../../assets/tables/lotus-preview.png'),
  },
  palace: {
    label: 'Royal Velvet', shape: 'oval', seat: '#4C132C',
    image: require('../../assets/tables/palace.png'), preview: require('../../assets/tables/palace-preview.png'),
  },
} as const;

export type TableDesign = keyof typeof tableDesigns;
const designKey = 'gamepal.table.design';
type Dealer = keyof typeof dealers;
const dealerKey = 'gamepal.table.dealer';
type Theme = keyof typeof tableBackgrounds;
const preferenceKey = 'gamepal.table.background';
const sizeKey = 'gamepal.table.cardSize';
const SceneryContext = createContext({
  theme: 'mountains' as Theme,
  loading: true,
  design: 'maple' as TableDesign,
  selectDesign: (_design: TableDesign) => {},
  dealer: 'violet' as Dealer,
  selectDealer: (_dealer: Dealer) => {},
  cardSize: 'Medium' as CardSize,
  selectCardSize: (_size: CardSize) => {},
  selectTheme: (_theme: Theme) => {},
});

export function TableSceneryProvider({ children }: { children: ReactNode }) {
  const storage = useSaveStore();
  const [design, setDesign] = useState<TableDesign>('maple');
  const [dealer, setDealer] = useState<Dealer>('violet');
  const [theme, setTheme] = useState<Theme>('mountains');
  const [cardSize, setCardSize] = useState<CardSize>('Medium');
  const writes = useRef(Promise.resolve());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      storage.getItem(preferenceKey), storage.getItem(sizeKey),
      storage.getItem(dealerKey), storage.getItem(designKey),
    ]).then(([value, size, host, surface]) => {
      if (!mounted) return;
      if (surface && Object.hasOwn(tableDesigns, surface)) setDesign(surface as TableDesign);
      if (value && Object.hasOwn(tableBackgrounds, value)) setTheme(value as Theme);
      if (host && Object.hasOwn(dealers, host)) setDealer(host as Dealer);
      if (size && Object.hasOwn(cardSizes, size)) setCardSize(size as CardSize);
    }).catch(() => {}).finally(() => {
      if (mounted) setLoading(false);
    });
    return () => { mounted = false; };
  }, []);

  function save(key: string, value: string) {
    writes.current = writes.current.then(() => storage.setItem(key, value)).catch(() => {});
  }

  return <SceneryContext.Provider value={{
    theme, loading, cardSize, dealer, design,
    selectDesign: value => { setDesign(value); save(designKey, value); },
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
