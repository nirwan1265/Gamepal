import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSaveStore } from '@/src/account/AccountProvider';
import {
  buildForFrame,
  buildLabel,
  buildsFor,
  characterKey,
  choices,
  metals,
  stones,
  palettes,
  presets,
  readLook,
  shuffleLook,
  type Look,
} from '@/src/character/catalog';
import { coversHair } from '@/src/character/headwear';
import { useWallet } from '@/src/arcade/WalletProvider';
import { previews } from '@/src/character/previews';
import { Stage } from '@/src/character/Stage';
import type { Focus } from '@/src/character/render';

const tabs = ['Looks', 'Body', 'Face', 'Makeup', 'Hair', 'Style', 'Gear', 'Ink'] as const;
type Tab = (typeof tabs)[number];
const focusFor: Record<Tab, Focus> = {
  Looks: 'Full',
  Body: 'Full',
  Face: 'Face',
  Makeup: 'Face',
  Hair: 'Face',
  Style: 'Full',
  Gear: 'Face',
  Ink: 'Detail',
};
const labels: Record<keyof Look, string> = {
  frame: 'Frame',
  face: 'Face shape',
  build: 'Body type',
  height: 'Height',
  skin: 'Skin tone',
  eyes: 'Eye shape',
  nose: 'Nose shape',
  iris: 'Eye color',
  headSize: 'Head size',
  lashes: 'Upper lashes',
  lowerLashes: 'Lower lashes',
  density: 'Lash density',
  mascara: 'Mascara color',
  shadow: 'Eye shadow',
  glitter: 'Eye glitter',
  blush: 'Cheek blush',
  finish: 'Lip finish',
  lips: 'Lip shape',
  lipstick: 'Lipstick',
  hair: 'Hairstyle',
  hairColor: 'Hair color',
  beard: 'Facial hair',
  outfit: 'Outfit',
  hat: 'Hats',
  hatColor: 'Hat color',
  hatTrim: 'Hat trim',
  shoeColor:'Shoes',
  special: 'Pahiran special',
  shoes: 'Pahiran shoes',
  jewel: 'Gamepal necklaces',
  earJewel: 'Gamepal earrings',
  wristJewel: 'Gamepal bracelets',
  fabric: 'Main color',
  trim: 'Accent color',
  glasses: 'Glasses',
  lenses: 'Lenses',
  frameMetal: 'Frame finish',
  earMetal: 'Earring metal',
  earStone: 'Earring stone',
  earSize: 'Earring size',
  neckMetal: 'Necklace metal',
  neckStone: 'Necklace stone',
  neckSize: 'Necklace size',
  earrings: 'Earrings',
  bangles: 'Wrist',
  wristSide: 'Wear on',
  wristMetal: 'Bracelet metal',
  wristStone: 'Bracelet stone',
  wristSize: 'Bracelet size',
  necklace: 'Necklace',
  tattoo: 'Forearm tattoo',
};
const hatNames = [
  'Original',
  'Ivory',
  'Black',
  'Straw',
  'Cocoa',
  'Cherry',
  'Orange',
  'Gold',
  'Forest',
  'Mint',
  'Blue',
  'Violet',
  'Pink',
];
const names: Record<keyof typeof palettes, string[]> = {
  hatColor: hatNames,
  hatTrim: hatNames,
  skin: ['Porcelain', 'Sand', 'Honey', 'Caramel', 'Amber', 'Bronze', 'Chestnut', 'Espresso'],
  hairColor: ['Black', 'Espresso', 'Auburn', 'Blond', 'Silver', 'Cherry', 'Violet', 'Blue', 'Teal', 'Pink'],
  iris: ['Brown', 'Amber', 'Honey', 'Green', 'Blue', 'Violet', 'Gray'],
  lipstick: [
    'Natural',
    'Coral',
    'Rose',
    'Berry',
    'Plum',
    'Cocoa',
    'Wine',
    'Brick',
    'Pink',
    'Poppy',
    'Mauve',
    'Nude',
    'Garnet',
  ],
  mascara: ['Black', 'Brown', 'Indigo', 'Purple', 'Teal', 'Berry'],
  shadow: ['None', 'Copper', 'Rose', 'Violet', 'Ocean', 'Jade', 'Smoky', 'Bronze'],
  glitter: ['None', 'Gold', 'Silver', 'Pink', 'Lilac', 'Mint'],
  blush: ['None', 'Rose', 'Peach', 'Berry', 'Clay', 'Orchid'],
  shoeColor:['Match outfit','Ivory','Black','Leather','Red','Blue','Green','Gold'],
  fabric: ['Blue', 'Teal', 'Purple', 'Cherry', 'Orange', 'Yellow', 'Slate', 'Ivory', 'Burgundy', 'Black'],
  trim: ['Cream', 'Gold', 'Red', 'Pink', 'Mint', 'Blue', 'Purple', 'Black'],
};
const gearTabs = ['glasses', 'earrings', 'necklace', 'bangles', 'hat'] as const;
type GearTab = (typeof gearTabs)[number];
const gearFocus = (key: GearTab) => (key === 'bangles' ? 'Wrist' : key === 'necklace' ? 'Detail' : 'Face');

function Title({ children }: { children: string }) {
  return <Text style={s.title}>{children}</Text>;
}
function Tile({
  label,
  selected,
  image,
  onPress,
}: {
  label: string;
  selected: boolean;
  image?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      aria-checked={selected}
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [s.tile, !!image && s.photo, selected && s.chosen, pressed && s.pressed]}
    >
      {image && <Image resizeMode="contain" source={previews[image]} style={s.preview} />}
      <Text style={[s.name, selected && s.dark]}>{label}</Text>
      {selected && image && <Text style={s.check}>✓</Text>}
    </Pressable>
  );
}
export default function Character() {
  const router = useRouter();
  const storage = useSaveStore();
  const { width, height } = useWindowDimensions();
  const wide = width > height || width >= 820;
  const {section}=useLocalSearchParams<{section?:string}>();
  const villageShop = section === 'clothing' || section === 'shoes';
  const [tab, setTab] = useState<Tab>(section === 'jewellery' ? 'Gear' : villageShop ? 'Style' : 'Looks');
  const [gear, setGear] = useState<GearTab>(section==='jewellery'?'earrings':'glasses');
  const [customizing, setCustomizing] = useState(false);
  const [focus, setFocus] = useState<Focus>(section==='jewellery'?'Face':'Full');
  const [saved, setSaved] = useState<Look>();
  const [look, setLook] = useState<Look>(presets[0].look);
  const account = useWallet();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    storage
      .getItem(characterKey)
      .then((raw) => {
        if (!active) return;
        const initial = readLook(raw);
        setLook(initial);
        setSaved(initial);
      })
      .catch(() => setError('Unable to load your character. Reopen the editor to try again.'));
    return () => {
      active = false;
    };
  }, [storage]);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/profile'));
  async function save() {
    if (!saved || busy) return;
    setBusy(true);
    try {
      await storage.setItem(characterKey, JSON.stringify(look));
      back();
    } catch {
      setError('Unable to save. Try again.');
      setBusy(false);
    }
  }
  function select(key: keyof Look, value: string | number) {
    if (key === 'frame' && (value === 'Male' || value === 'Female'))
      setLook({ ...look, frame: value, build: buildForFrame(value, look.build) });
    else if (key === 'hair' && coversHair(look.hat))
      setLook({ ...look, hair: value as Look['hair'], hat: 'None' });
    // A studio outfit takes off any Pahiran special set.
    else if (key === 'outfit') setLook({ ...look, outfit: value as Look['outfit'], special: 'None' });
    // A studio necklace takes off any Gamepal Jewellery piece.
    else if (key === 'necklace') setLook({ ...look, necklace: value as Look['necklace'], jewel: 'None' });
    else if (key === 'earrings') setLook({ ...look, earrings: value as Look['earrings'], earJewel: 'None' });
    else if (key === 'bangles') setLook({ ...look, bangles: value as Look['bangles'], wristJewel: 'None' });
    else if (
      (key === 'density' || key === 'mascara') &&
      look.lashes === 'Natural' &&
      look.lowerLashes === 'Bare'
    )
      setLook({ ...look, lashes: 'Mascara', [key]: value });
    else setLook({ ...look, [key]: value });
    if (key === 'hat' || key === 'earrings' || key === 'glasses') setFocus('Face');
    if (key === 'necklace') setFocus('Detail');
    if (key === 'bangles') setFocus('Wrist');
    if (key === 'outfit' || key === 'fabric' || key === 'trim') setFocus('Full');
  }
  // Special clothes and shoes appear here once bought at Pahiran in Chautari.
  function pahiran(key: 'special' | 'shoes' | 'jewel' | 'earJewel' | 'wristJewel', none: string, noneLabel: string) {
    const owned = (account.wallet.wardrobe ?? []).filter((name) => (choices[key] as readonly string[]).includes(name));
    if (!owned.length) return null;
    return (
      <View style={s.section}>
        <Title>{labels[key]}</Title>
        <View style={s.grid}>
          {[none, ...owned].map((label) => (
            <Tile key={label} label={label === none ? noneLabel : label} selected={look[key] === label} onPress={() => select(key, label)} />
          ))}
        </View>
      </View>
    );
  }
  function row(key: keyof typeof choices, showTitle = true) {
    const options = key === 'build' ? buildsFor(look.frame) : choices[key];
    const accessory = gearTabs.some((tab) => key === tab);
    return (
      <View style={s.section}>
        {showTitle && <Title>{labels[key]}</Title>}
        <View style={s.grid}>
          {options
            .filter((label) => !accessory || label !== 'None')
            .map((label) => (
              <Tile
                key={label}
                label={
                  key === 'face' && label === 'Pear'
                    ? 'Triangle (pear)'
                    : key === 'build'
                      ? buildLabel(look.frame, label as Look['build'])
                      : label
                }
                selected={look[key] === label}
                onPress={() => select(key, label)}
                image={
                  key === 'hair' || key === 'outfit'
                    ? label
                    : key === 'face'
                      ? look.frame + label
                      : key === 'build'
                        ? 'build' + look.frame + label
                      : accessory || ['beard', 'eyes', 'nose', 'lips'].includes(key)
                        ? key + label
                        : undefined
                }
              />
            ))}
        </View>
      </View>
    );
  }
  function material(
    key: 'frameMetal' | 'earMetal' | 'neckMetal' | 'earStone' | 'neckStone' | 'wristMetal' | 'wristStone',
  ) {
    const palette: Record<string, string> = key.endsWith('Stone') ? stones : metals;
    return (
      <View style={s.section}>
        <View style={s.between}>
          <Title>{labels[key]}</Title>
          <Text style={s.hint}>{look[key]}</Text>
        </View>
        <View style={s.grid}>
          {choices[key].map((name) => (
            <Pressable
              key={name}
              accessibilityRole="radio"
              accessibilityLabel={labels[key] + ' ' + name}
              aria-checked={name === look[key]}
              onPress={() => select(key, name)}
              style={[s.swatch, name === look[key] && s.selectedSwatch]}
            >
              <View style={[s.pigment, { backgroundColor: palette[name] }]}>
                {name === look[key] && <Text style={s.tick}>✓</Text>}
              </View>
            </Pressable>
          ))}
        </View>
      </View>
    );
  }
  function colors(key: keyof typeof palettes) {
    const options = palettes[key] as readonly string[];
    return (
      <View style={s.section}>
        <View style={s.between}>
          <Title>{labels[key]}</Title>
          <Text style={s.hint}>{names[key][options.indexOf(look[key])]}</Text>
        </View>
        <View style={s.grid}>
          {options.map((color, i) => {
            const active = look[key] === color;
            return (
              <Pressable
                key={color}
                accessibilityRole="radio"
                accessibilityLabel={labels[key] + ' ' + names[key][i]}
                aria-checked={active}
                onPress={() => select(key, color)}
                style={[s.swatch, active && s.selectedSwatch]}
              >
                <View
                  style={[
                    s.pigment,
                    {
                      backgroundColor:
                        color === 'None' || color === 'Original'
                          ? '#373262'
                          : color === 'Natural'
                            ? look.skin
                            : color,
                    },
                  ]}
                >
                  {color === 'None' && <View style={s.slash} />}
                  {color === 'Original' && !active && <Text style={s.name}>↺</Text>}
                  {active && <Text style={s.tick}>✓</Text>}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }
  const action = (label: string, run: () => void, icon = label, primary = false, disabled = false) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled || busy}
      onPress={run}
      style={({ pressed }) => [s.action, primary && s.save, (pressed || disabled || busy) && s.pressed]}
    >
      <Text style={[s.name, primary && s.dark]}>{icon}</Text>
    </Pressable>
  );
  function adjust(key: 'headSize' | 'density', min: number, max: number, step: number) {
    const value = look[key];
    return (
      <View style={[s.between, { flexWrap: 'wrap' }]}>
        <Title>{labels[key]}</Title>
        <View style={s.header}>
          {action(
            'Decrease ' + labels[key],
            () => select(key, Math.max(min, value - step)),
            '−',
            false,
            value <= min,
          )}
          <Text style={[s.name, { minWidth: 46 }]}>
            {value}
            {key === 'headSize' ? '%' : ' / 5'}
          </Text>
          {action(
            'Increase ' + labels[key],
            () => select(key, Math.min(max, value + step)),
            '+',
            false,
            value >= max,
          )}
        </View>
      </View>
    );
  }
  const changeHeight = (step: number) => select('height', Math.max(145, Math.min(200, look.height + step)));
  return (
    <SafeAreaView style={s.screen}>
      <View style={s.content}>
        <View style={s.header}>
          {action('Back without saving', back, '‹')}
          <Text style={[s.title, { flex: 1, fontSize: width < 430 ? 19 : 24 }]}>
            {villageShop ? (section === 'shoes' ? 'Shoe shop' : 'Clothing shop') : width < 350 ? 'Studio' : width < 520 ? 'Character' : 'Character studio'}
          </Text>
          {action('Reset changes', () => saved && setLook(saved), 'Reset')}
          {!villageShop && action('Randomize', () => setLook(shuffleLook(look.frame)), width < 370 ? '⚄' : 'Shuffle')}
          {action('Save character', save, 'Save', true, !saved)}
        </View>
        {!!error && (
          <Text accessibilityRole="alert" style={s.hint}>
            {error}
          </Text>
        )}
        {saved && (
          <View pointerEvents={busy ? 'none' : 'auto'} style={[s.layout, wide && s.landscape]}>
            <View style={wide ? { flex: 1 } : { height: Math.min(height * 0.411, 430) }}>
              <Stage look={look} focus={focus} setFocus={setFocus} />
            </View>
            <View style={[s.panel, wide && { flex: 1.11 }]}>
              {!villageShop && <View style={s.nav}>
                {tabs.map((item) => (
                  <Pressable
                    key={item}
                    accessibilityRole="tab"
                    aria-selected={tab === item}
                    onPress={() => {
                      setTab(item);
                      setCustomizing(false);
                      setFocus(item === 'Gear' ? gearFocus(gear) : focusFor[item]);
                    }}
                    style={[
                      s.tab,
                      (wide ? width < 838 : width < 444) && { flexBasis: '25%' },
                      item === tab && s.active,
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={[
                        s.tabText,
                        (wide ? width < 970 : width < 500) && { fontSize: 13 },
                        item === tab && s.dark,
                      ]}
                    >
                      {item}
                    </Text>
                  </Pressable>
                ))}
              </View>}
              {tab === 'Gear' && (
                <View style={s.gearNav}>
                  {gearTabs.map((key) => (
                    <Pressable
                      key={key}
                      accessibilityRole="tab"
                      aria-selected={key === gear}
                      onPress={() => {
                        setGear(key);
                        setCustomizing(false);
                        setFocus(gearFocus(key));
                      }}
                      style={[s.tab, { flexBasis: '20%' }, gear === key && s.chosen]}
                    >
                      <Text
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        style={[
                          s.name,
                          { fontSize: (wide ? width < 800 : width < 400) ? 11 : 13 },
                          gear === key && s.dark,
                        ]}
                      >
                        {labels[key]}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}
              <ScrollView
                key={tab === 'Gear' ? gear : tab}
                contentContainerStyle={s.options}
                showsVerticalScrollIndicator
              >
                {tab === 'Looks' && (
                  <>
                    {row('frame', false)}
                    <Title>Starter looks</Title>
                    <View style={s.grid}>
                      {presets
                        .filter((p) => p.look.frame === look.frame)
                        .map((p) => (
                          <Tile
                            key={p.name}
                            label={p.name}
                            image={p.name}
                            selected={(Object.keys(look) as (keyof Look)[]).every(
                              (k) => look[k] === p.look[k],
                            )}
                            onPress={() => {
                              setLook(p.look);
                              setFocus('Full');
                            }}
                          />
                        ))}
                    </View>
                    <Text style={s.hint}>
                      Pick a complete look, then change any detail. Drag your character to turn.
                    </Text>
                  </>
                )}
                {tab === 'Body' && (
                  <>
                    {row('frame', false)}
                    {row('build')}
                    <View style={s.between}>
                      <Title>Height</Title>
                      <View style={s.header}>
                        {action('Shorter', () => changeHeight(-5), '−', false, look.height <= 145)}
                        <Text style={s.name}>{look.height} cm</Text>
                        {action('Taller', () => changeHeight(5), '+', false, look.height >= 200)}
                      </View>
                    </View>
                    {colors('skin')}
                  </>
                )}
                {tab === 'Face' && (
                  <>
                    {row('frame', false)}
                    {adjust('headSize', 90, 110, 2)}
                    {row('face')}
                    {row('eyes')}
                    {colors('iris')}
                    {row('nose')}
                    {row('lips')}
                  </>
                )}
                {tab === 'Makeup' && (
                  <>
                    {row('lashes')}
                    {row('lowerLashes')}
                    {adjust('density', 1, 5, 1)}
                    {colors('mascara')}
                    {colors('shadow')}
                    {colors('glitter')}
                    {colors('blush')}
                    {row('finish')}
                    {colors('lipstick')}
                  </>
                )}
                {tab === 'Hair' && (
                  <>
                    {colors('hairColor')}
                    {row('hair')}
                    {row('beard')}
                  </>
                )}
                {tab === 'Style' && (
                  <>
                    {section !== 'shoes' && <>
                      {row('outfit')}
                      {colors('fabric')}
                      {colors('trim')}
                    </>}
                    {section !== 'clothing' && colors('shoeColor')}
                    {pahiran('special', 'None', 'Studio outfit')}
                    {pahiran('shoes', 'Default', 'Studio shoes')}
                    {!villageShop && action(
                      'Choose a hat',
                      () => {
                        setGear('hat');
                        setCustomizing(false);
                        setTab('Gear');
                        setFocus('Face');
                      },
                      'Hats  ·  ' + look.hat + '  ›',
                    )}
                  </>
                )}
                {tab === 'Gear' && (
                  <>
                    <View style={s.grid}>
                      <Tile
                        label="None"
                        selected={look[gear] === 'None'}
                        onPress={() => {
                          select(gear, 'None');
                          setCustomizing(false);
                        }}
                      />
                      <Pressable
                        accessibilityRole="button"
                        aria-expanded={customizing}
                        onPress={() => setCustomizing(!customizing)}
                        style={[s.tile, customizing && s.chosen]}
                      >
                        <Text style={[s.name, customizing && s.dark]}>
                          {gear === 'hat'
                            ? 'Hat colors'
                            : gear === 'bangles'
                              ? 'Bracelet options'
                              : gear === 'glasses'
                                ? 'Frame finish'
                                : 'Materials & size'}{' '}
                          {customizing ? '▴' : '▾'}
                        </Text>
                      </Pressable>
                    </View>
                    {gear === 'hat' && customizing && (
                      <>
                        {colors('hatColor')}
                        {colors('hatTrim')}
                      </>
                    )}
                    {gear === 'bangles' && customizing && (
                      <>
                        {row('wristSide')}
                        {['Gold stack', 'Silver cuffs', 'Beaded'].includes(look.bangles) ? (
                          <Text style={s.hint}>This classic bracelet has a fixed finish and size.</Text>
                        ) : (
                          <>
                            {material('wristMetal')}
                            {material('wristStone')}
                            {row('wristSize')}
                          </>
                        )}
                      </>
                    )}
                    {gear === 'glasses' && (
                      <>
                        {row('lenses', false)}
                        {customizing && material('frameMetal')}
                      </>
                    )}
                    {customizing && gear === 'earrings' && (
                      <>
                        {material('earMetal')}
                        {look.earrings !== 'Hoops' && look.earrings !== 'Studs' && material('earStone')}
                        {row('earSize')}
                      </>
                    )}
                    {customizing && gear === 'necklace' && (
                      <>
                        {material('neckMetal')}
                        {look.necklace !== 'Rope chain' && material('neckStone')}
                        {row('neckSize')}
                      </>
                    )}
                    {row(gear, false)}
                    {gear === 'necklace' && pahiran('jewel', 'None', 'Studio necklace')}
                    {gear === 'earrings' && pahiran('earJewel', 'None', 'Studio earrings')}
                    {gear === 'bangles' && pahiran('wristJewel', 'None', 'Studio bangles')}
                  </>
                )}
                {tab === 'Ink' && (
                  <>
                    {row('tattoo')}
                    <Text style={s.hint}>
                      Shown on your character’s left forearm. Drag to rotate for a closer look.
                    </Text>
                  </>
                )}
              </ScrollView>
            </View>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#131132' },
  content: {
    flex: 1,
    width: '100%',
    alignSelf: 'center',
    maxWidth: 1270,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 9,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontFamily: 'Lilita', color: '#fcfaff', fontSize: 21 },
  action: {
    backgroundColor: '#383378',
    borderRadius: 14,
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    borderBottomWidth: 3,
    borderColor: '#292453',
  },
  save: { backgroundColor: '#ffce46', borderColor: '#cc7720', paddingHorizontal: 17 },
  layout: { flex: 1, gap: 10 },
  landscape: { flexDirection: 'row' },
  panel: { flex: 1, backgroundColor: '#211d4e', borderRadius: 21, overflow: 'hidden' },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#302a69',
    padding: 4,
    flexWrap: 'wrap',
  },
  tab: {
    minWidth: 44,
    flex: 1,
    flexBasis: '12.5%',
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  active: { backgroundColor: '#6ee6f9' },
  tabText: { fontFamily: 'Lilita', fontSize: 16, color: '#dcdafa' },
  gearNav: { flexDirection: 'row', margin: 6, backgroundColor: '#312d64', borderRadius: 14 },
  options: { padding: 14, gap: 17, paddingBottom: 32 },
  section: { gap: 9 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  tile: {
    backgroundColor: '#36326b',
    borderRadius: 15,
    borderWidth: 2,
    borderColor: '#50488c',
    flexGrow: 1,
    minWidth: '22%',
    minHeight: 46,
    padding: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: { width: '30%', flexGrow: 0, flexBasis: '31%', backgroundColor: '#3c408a', overflow: 'hidden' },
  preview: { width: '100%', height: 96, maxHeight: 118 },
  chosen: { borderColor: '#ffb835', backgroundColor: '#ffe195' },
  name: { fontSize: 15, color: '#fff', fontWeight: '800', textAlign: 'center' },
  check: {
    position: 'absolute',
    right: 4,
    top: 4,
    fontWeight: '900',
    backgroundColor: '#ffcd3b',
    borderRadius: 12,
    width: 22,
    height: 22,
    textAlign: 'center',
    color: '#312350',
    lineHeight: 22,
  },
  dark: { color: '#23194b' },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    flexWrap: 'wrap',
  },
  hint: { color: '#c6c3f4', fontSize: 14, lineHeight: 20 },
  slash: {
    position: 'absolute',
    height: 2,
    width: 30,
    backgroundColor: '#ff868c',
    transform: [{ rotate: '-45deg' }],
  },
  swatch: { width: 45, height: 45, padding: 2, borderWidth: 2, borderColor: 'transparent', borderRadius: 27 },
  selectedSwatch: { borderColor: '#ffcf40' },
  pigment: {
    flex: 1,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ffffff66',
  },
  tick: {
    color: 'white',
    backgroundColor: '#15153399',
    borderRadius: 12,
    fontWeight: '900',
    fontSize: 15,
    textAlign: 'center',
    width: 22,
    lineHeight: 22,
  },
  pressed: { opacity: 0.6 },
});
