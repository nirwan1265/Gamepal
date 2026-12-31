import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { combos, directions, type Direction } from '../games/skate/controls';
import { airSpecials, lipSpecial, manualSpecials, railSpecials } from '../games/skate/specials';
import { biggerFlip, freestyle, lateFlips, plants, secondGrab, slides, stalls } from '../games/skate/tricks';

/** How to do every trick, in the skate park's pause menu. Every table is read by stick direction. */
const arrows: Record<Direction, string> = {
  '': '•',
  '↑': '↑',
  '↓': '↓',
  '←': '←',
  '→': '→',
  '↑←': '↖',
  '↑→': '↗',
  '↓←': '↙',
  '↓→': '↘',
};
const web = Platform.OS === 'web';
const key = (name: string, letter: string) => (web ? `${name} (${letter})` : name);
type Page = { name: string; text: string[]; heads?: string[]; row?: (d: Direction) => string[] };
const then = (list: (string | undefined)[]) => list.filter(Boolean).join(' › ');
const pages: Page[] = [
  {
    name: 'Specials',
    text: [
      `Land tricks to fill the gold SPECIAL button. When it lights up, tap it${web ? ' or press Space' : ''}. That is all. It works anywhere, at any height, and the button always shows the trick you will get.`,
      'Hold the stick a different way to pick another special. In the air it changes to AGAIN for a moment: tap it for a bigger one.',
      'It stays lit until you fall or stop doing tricks. Doing the same special over and over pays less each time.',
    ],
    heads: ['In the air · tap › again', 'On a rail', 'In a manual'],
    row: (d) => [then(airSpecials[d].map((m) => m.name)), railSpecials[d].name, manualSpecials[d].name],
  },
  {
    name: 'Basics',
    text: [
      `Stick or arrows to ride. Hold ${key('Jump', 'S')} and let go to pop. In the air, tap ${key('Flip', 'A')} or hold ${key('Grab', 'D')}. Hold left or right to spin.`,
      `Tap ${key('Manual', 'W')} to balance on two wheels: push forward or back to stay up. On a rail or the edge of a bowl, balance left and right.`,
      'Mix different tricks and link them with manuals. Every new trick multiplies the score. Roll away clean to bank it.',
      'Jump with ↓ for a Boneless, ↙ for a No Comply, ↘ for a Fastplant. Jump out of a Nose Manual for a Nollie.',
      `Near a landing, flick the stick back then forward for a Manual, forward then back for a Nose Manual. Landing in a bowl, tap ${key('Revert', 'W')} to keep the combo going.`,
      `The painted wall: hit it straight on for a Wall bounce, with ↓ for a Wall Plant, or along it for a Wallride. Tap ${key('Jump', 'S')} on the wall for a Wallie. Fly from flat ground into a bowl for an Acid Drop.`,
    ],
  },
  {
    name: 'Flips',
    text: [`Tap ${key('Flip', 'A')}. Tap again straight away for a bigger flip, and once more for a triple. The second flip of the same jump is a late flip.`],
    heads: ['Flip · tap › again', 'Second flip · tap › again'],
    row: (d) => {
      const [first, late] = [combos[d][0], lateFlips[d]];
      const next = biggerFlip[first];
      return [then([first, next, next && biggerFlip[next]]), then([late, biggerFlip[late]])];
    },
  },
  {
    name: 'Grabs',
    text: [`Hold ${key('Grab', 'D')} in the air. The longer you hold, the more it scores. Tap then hold for the second one.`],
    heads: ['Hold', 'Tap, then hold'],
    row: (d) => [combos[d][1], secondGrab[combos[d][1]]],
  },
  {
    name: 'Rails',
    text: [`Jump onto a rail and you grind. The stick picks which. While you are on it, ${key('Grind', 'W')} and ${key('Slide', 'D')} change the trick.`],
    heads: ['Grind', 'Slide'],
    row: (d) => [combos[d][2], slides[d]],
  },
  {
    name: 'Manuals',
    text: [`In a manual, tap ${key('Trick', 'D')} to stand on the board another way. Tap ${key('End', 'W')} to roll on.`],
    heads: ['Trick'],
    row: (d) => [freestyle[d]],
  },
  {
    name: 'Bowl edge',
    text: [
      `Ride up the side of a bowl and tap ${key('Lip', 'W')} to stop on the edge. Then ${key('Stall', 'W')} or ${key('Plant', 'D')} changes the trick, and ${key('Drop', 'S')} goes back in.`,
      `Special on the edge: ${lipSpecial.name}.`,
    ],
    heads: ['Stall', 'Plant'],
    row: (d) => [stalls[d], plants[d]],
  },
];

export function SkateGuide() {
  const [open, setOpen] = useState(pages[0].name);
  const page = pages.find((p) => p.name === open)!;
  return (
    <View style={{ alignSelf: 'stretch', gap: 10 }}>
      <Text style={[s.head, { textAlign: 'center' }]}>HOW TO DO TRICKS</Text>
      <View style={s.tabs}>
        {pages.map(({ name }) => (
          <Pressable
            key={name}
            accessibilityRole="tab"
            accessibilityState={{ selected: name === open }}
            onPress={() => setOpen(name)}
            style={[s.tab, name === open && { backgroundColor: '#ffca59', borderColor: '#fff0be' }]}
          >
            <Text style={[s.cell, name === open && { color: '#181936' }]}>{name}</Text>
          </Pressable>
        ))}
      </View>
      {page.text.map((line) => (
        <Text key={line} style={s.copy}>
          {line}
        </Text>
      ))}
      {page.row && (
        <View>
          <View style={s.line}>
            <Text style={[s.arrow, s.head]}>STICK</Text>
            {page.heads!.map((h) => (
              <Text key={h} style={[s.cell, s.wide, { color: '#74f5cc' }]}>
                {h}
              </Text>
            ))}
          </View>
          {directions.map((d) => (
            <View key={d} style={s.line}>
              <Text style={[s.arrow, { fontSize: 19 }]}>{arrows[d]}</Text>
              {page.row!(d).map((cell, i) => (
                <Text key={i} style={[s.cell, s.wide]}>
                  {cell}
                </Text>
              ))}
            </View>
          ))}
          <Text style={[s.copy, { marginTop: 8 }]}>• is the stick at rest.</Text>
        </View>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  head: { color: '#74f5cc', fontWeight: '900', letterSpacing: 1.2, fontSize: 11 },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  tab: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#9994cb',
    justifyContent: 'center',
  },
  copy: { color: 'white', fontSize: 15, lineHeight: 20 },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    borderBottomColor: '#ffffff22',
    borderBottomWidth: 1,
  },
  arrow: { width: 50, color: '#74f5cc', fontWeight: '900', textAlign: 'center' },
  cell: { fontSize: 13, color: 'white', fontWeight: '700' },
  wide: { flex: 1 },
});
