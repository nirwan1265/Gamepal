import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

type Cue = 'ring' | 'horn' | 'card' | 'chip' | 'dice' | 'piece' | 'spike';
type Preference = 'sound' | 'vibration' | 'autoShuffle' | 'skipDeal' | 'hints';

const storageKeys = { hints: 'gamepal.cards.hints', autoShuffle: 'gamepal.cards.autoShuffle', skipDeal: 'gamepal.cards.skipDeal', sound: 'gamepal.feedback.sound', vibration: 'gamepal.feedback.vibration' };
const FeedbackContext = createContext<{
  hints: boolean;
  autoShuffle: boolean;
  skipDeal: boolean;
  sound: boolean;
  vibration: boolean;
  ready: boolean;
  setPreference: (preference: Preference, enabled: boolean) => void;
  cue: (event: Cue) => void;
} | null>(null);

export function GameFeedback({ children }: { children: ReactNode }) {
  const [autoShuffle, setAutoShuffle] = useState(false);
  const [skipDeal, setSkipDeal] = useState(false);
  const [hints, setHints] = useState(true);
  const [sound, setSound] = useState(false);
  const [vibration, setVibration] = useState(false);
  const [ready, setReady] = useState(false);
  const horn = useAudioPlayer(require('../../assets/sounds/horn.wav'));
  const ring = useAudioPlayer(require('../../assets/sounds/ring.wav'));
  const card = useAudioPlayer(require('../../assets/sounds/card.wav'));
  const chip = useAudioPlayer(require('../../assets/sounds/chip.wav'));
  const dice = useAudioPlayer(require('../../assets/sounds/dice.wav'));
  const spike = useAudioPlayer(require('../../assets/sounds/spike.wav'));
  const piece = useAudioPlayer(require('../../assets/sounds/piece.wav'));

  useEffect(() => {
    let mounted = true;
    AsyncStorage.multiGet(Object.values(storageKeys)).then((entries) => {
      if (!mounted) return;
      const preferences = new Map(entries);
      setAutoShuffle(preferences.get(storageKeys.autoShuffle) === 'on');
      setSkipDeal(preferences.get(storageKeys.skipDeal) === 'on');
      setHints(preferences.get(storageKeys.hints) !== 'off');
      setSound(preferences.get(storageKeys.sound) === 'on');
      setVibration(preferences.get(storageKeys.vibration) === 'on');
    }).catch(() => {}).finally(() => {
      if (mounted) setReady(true);
    });
    return () => { mounted = false; };
  }, []);

  const setPreference = useCallback((preference: Preference, enabled: boolean) => {
    if (!ready) return;
    const setters = { hints: setHints, sound: setSound, vibration: setVibration, autoShuffle: setAutoShuffle, skipDeal: setSkipDeal };
    setters[preference](enabled);
    void AsyncStorage.setItem(storageKeys[preference], enabled ? 'on' : 'off').catch(() => {});
  }, [ready]);

  const cue = useCallback((event: Cue) => {
    if (sound) {
      const player = { ring, horn, card, chip, dice, piece, spike }[event];
      // Reset before each one-shot cue. Keep web play in the gesture when one is present.
      void player.seekTo(0).catch(() => {});
      player.play();
    }
    if (vibration && event !== 'horn') {
      const pulse = Platform.OS === 'android'
        ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Segment_Tick)
        : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      void pulse.catch(() => {});
    }
  }, [ring, horn, card, chip, dice, piece, spike, sound, vibration]);

  return <FeedbackContext.Provider value={{ hints, autoShuffle, skipDeal, sound, vibration, ready, setPreference, cue }}>
    {children}
  </FeedbackContext.Provider>;
}

export function useGameFeedback() {
  const feedback = useContext(FeedbackContext);
  if (!feedback) throw new Error('GameFeedback must wrap the game routes.');
  return feedback;
}
