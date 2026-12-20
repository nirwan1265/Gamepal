import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

// 'yes' puts the joystick on the left. Older versions stored a flag per sport.
const key = 'gamepal.joystick.left.v1';
async function readSide() {
  const saved = await AsyncStorage.getItem(key);
  if (saved !== null) return saved === 'yes';
  const previous = await Promise.all(
    ['volleyball', 'tennis', 'football'].map((sport) => AsyncStorage.getItem('gamepal.' + sport + '.swap.v1')),
  );
  return previous.filter((v) => v === 'yes').length > previous.filter((v) => v === 'no').length;
}

export function useJoystick() {
  const [left, setLeft] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      setReady(false);
      readSide()
        .then((value) => {
          if (active) {
            setLeft(value);
            setError(false);
          }
        })
        .catch(() => {
          if (active) setError(true);
        })
        .finally(() => {
          if (active) setReady(true);
        });
      return () => {
        active = false;
      };
    }, []),
  );
  function choose(value: boolean) {
    setLeft(value);
    setError(false);
    void AsyncStorage.setItem(key, value ? 'yes' : 'no').catch(() => setError(true));
  }
  return [left, choose, ready, error] as const;
}
