import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Raised, Lettering, s } from '../arcade/Arcade';
import type { Game } from '../data/games';
import { ActionGear } from './football/ActionGear';
import { tutorials } from '../data/tutorials';

export function GameTutorial({ game, finish, rules }: { game: Game; finish: () => void; rules: () => void }) {
  const [index, select] = useState(0);
  const [tried, tryControl] = useState(false);
  const steps = tutorials[game.slug];
  const [control, instruction, outcome] = steps[index];
  const gear = (['Pass', 'Shoot', 'Skills', 'Lob', 'Tackle', 'Switch', 'Slide'] as const)
    .find(label => game.slug === 'football' && control.startsWith(label));
  function go(next: number) {
    select(next);
    tryControl(false);
  }
  return <>
    <Text style={s.label}>{game.name} · Step {index + 1} of {steps.length}</Text>
    <View style={[s.box, { gap: 12, alignItems: 'center', padding: 16 }]}>
      <Text accessibilityLiveRegion="polite" style={s.copy}>{instruction}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={'Try ' + control}
        onPress={() => tryControl(true)}
        style={{ minWidth: 96, minHeight: 54, padding: 12, alignItems: 'center', justifyContent: 'center',
          borderRadius: game.kind === 'Outdoor' ? 32 : 10, backgroundColor: tried ? '#24486a' : '#423488',
          borderWidth: 3, borderColor: tried ? '#a8edef' : '#ffcb47' }}>
        {gear && <View style={{ width: 58, height: 58 }}><ActionGear label={gear} active={tried} reduced /></View>}
        <Lettering size={20}>{control}</Lettering>
      </Pressable>
      <Text accessibilityLiveRegion="polite" style={s.copy}>{tried ? outcome : 'Tap the highlighted control to try this example.'}</Text>
    </View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {index > 0 && <Raised label="Previous step" color="#514483" style={{ minHeight: 44 }} onPress={() => go(index - 1)}>
        <Lettering size={18}>Back</Lettering></Raised>}
      <Raised label={index + 1 === steps.length ? 'Finish tutorial' : 'Next step'} color="#2468ad" style={{ minHeight: 44 }}
        onPress={() => index + 1 === steps.length ? finish() : go(index + 1)}>
        <Lettering size={18}>{index + 1 === steps.length ? 'Done' : 'Next ›'}</Lettering></Raised>
      <Raised label="Read full rules" color="#514483" style={{ minHeight: 44 }} onPress={rules}>
        <Lettering size={18}>Full rules</Lettering></Raised>
    </View>
  </>;
}
