import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';

export const tableBackgrounds = {
  mountains: { label: 'Mountains', image: require('../../assets/backgrounds/mountains.jpg') },
  ocean: { label: 'Ocean', image: require('../../assets/backgrounds/ocean.jpg') },
} as const;

type Theme = keyof typeof tableBackgrounds;
const preferenceKey = 'gamepal.table.background';
const SceneryContext = createContext({
  theme: 'mountains' as Theme,
  loading: true,
  selectTheme: (_theme: Theme) => {},
});

export function TableSceneryProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>('mountains');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(preferenceKey).then(value => {
      if (mounted && value && Object.hasOwn(tableBackgrounds, value)) setTheme(value as Theme);
    }).catch(() => {}).finally(() => {
      if (mounted) setLoading(false);
    });
    return () => { mounted = false; };
  }, []);

  return <SceneryContext.Provider value={{ theme, loading, selectTheme: value => {
    setTheme(value);
    void AsyncStorage.setItem(preferenceKey, value).catch(() => {});
  } }}>{children}</SceneryContext.Provider>;
}

export function useTableScenery() {
  return useContext(SceneryContext);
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
