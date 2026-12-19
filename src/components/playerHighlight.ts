import { StyleSheet } from 'react-native';

// Name backgrounds stay independent of the gold turn indicator.
export const playerHighlight = StyleSheet.create({
  Red: { backgroundColor: '#C51F32', color: '#FFFFFF' },
  Green: { backgroundColor: '#087343', color: '#FFFFFF' },
  Yellow: { backgroundColor: '#FFDA41', color: '#302004' },
  Blue: { backgroundColor: '#195AC2', color: '#FFFFFF' },
  Purple: { backgroundColor: '#7533AC', color: '#FFFFFF' },
  Orange: { backgroundColor: '#FF993D', color: '#331A04' },
  white: { backgroundColor: '#FFFDF5', color: '#171823', borderColor: '#897963' },
  black: { backgroundColor: '#202126', color: '#FFFFFF' },
  goats: { backgroundColor: '#FFFDF4', color: '#35281A', borderColor: '#756340' },
  tigers: { backgroundColor: '#8D3C19', color: '#FFFFFF' },
});

export const nameBadge = StyleSheet.create({
  label: {
    maxWidth: '100%', borderRadius: 7, overflow: 'hidden', borderWidth: 1,
    borderColor: '#FFFFFF70', textAlign: 'center', paddingHorizontal: 5,
    paddingVertical: 1, fontWeight: '800',
  },
}).label;
