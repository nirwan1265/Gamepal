import type { ReactNode } from 'react';
import { Image, StyleSheet } from 'react-native';
import { cardBacks } from '@/src/arcade/shopArt';
import { useWallet } from '@/src/arcade/WalletProvider';

// Keep decorative backs identical on the hand, in flight and at each seat.
export function CardBackArt({ children }: { children?: ReactNode }) {
  const source = cardBacks[useWallet().wallet.back];
  return source ? <Image source={source} accessible={false} resizeMode="stretch" style={styles.art} /> : children;
}

const styles = StyleSheet.create({
  art: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
});
