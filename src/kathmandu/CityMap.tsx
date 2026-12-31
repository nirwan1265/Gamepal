import { inside, skateStop } from '../games/skate/park';
import { stairApproach } from './transit';
import { pond, pier, flights, landings } from './lakesidePath';
import { bridgeZ, foot, farFoot, police, whiteShrine } from './jamalPath';
import { wallBlocks, terrace, pavilion, stoneTemple } from './gangaPath';
import { annapurna, smallTemple, balkumari } from './asonPath';
import { janbahalPagoda } from './janbahalPath';
import { stairAt, stairPath } from './ascent';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, G, Path, Rect, Text as Label } from 'react-native-svg';
import {
  destinations,
  streetRoute,
  crossings,
  medianEnd,
  casinoDoor,
  hotelGate,
  statue,
  margX,
  margStart,
  inMarg,
  hotelZ,
  shops,
  gateZ,
  palaceZ,
  circleZ,
} from './avenue';
import { bridge, course, streetStops } from './dallu';
import {
  inSquare,
  squareX,
  squareZ,
  heritageStops,
  maru,
  streetBlocks,
  buildings,
  palaceWings,
  monuments,
  stalls,
} from './oldTown';
import { canWalk, center, type Point } from './hill';
import { policePost } from './roundabouts';
import { dusk } from '../lounge/Dusk';

type Place = Point & { name: string; local?: string };
export const hillStop = { name: 'Swayambhunath', local: 'स्वयम्भूनाथ', x: 1.48, z: center + 26 };
const searchLabel = (d: Place) =>
  d.name + ' ' + (d.local ?? '') + (inMarg(d) ? ' Durbar Marg दरबार मार्ग' : '');
const places: Place[] = [
  maru,
  skateStop,
  hillStop,
  destinations[0],
  ...heritageStops.slice(1),
  destinations[1],
  ...destinations.slice(2 + heritageStops.length),
];
const cityPins = [
  hillStop,
  destinations[0],
  heritageStops[1],
  maru,
  destinations[1],
  destinations.find((d) => d.name === 'Soltini Casino')!,
  destinations.at(-1)!,
  streetStops[1],
  streetStops[6],
];
const ink = '#10182a',
  paper = '#fff3d6',
  gold = '#ffc768',
  water = '#235368';
const marks = [
  'Swayambhu',
  'Bus park',
  'Bishnumati',
  'Basantapur',
  'King Mahendra',
  'Soltini',
  'Narayanhiti',
  'Dallu',
  'Damai Tol',
];
// Local plan labels sit clear of the next marker even on the crowded market edge.
const detail: [string, number, number][] = [
  ['Durbar Square', 26, -30],
  ['Bridge', 0, 0],
  ['Maju Dega', 53, 2],
  ['Kasthamandap', -3, 40],
  ['Kumari Ghar', 2, 21],
  ['Jagannath', -55, 0],
  ['Hanuman Dhoka', -64, 9],
  ['Taleju', 44, -18],
  ['Tower', -40, -8],
  ['Pagoda', 44, 6],
  ['Shiva Parvati', 3, -14],
  ['Shikhara', -5, 74],
  ['Ganesh', 28, 25],
  ['Kal Bhairav', -63, -3],
  ['Great Bell', 47, 1],
  ['Octagonal', 47, -10],
  ['Garuda', -38, 5],
  ['Binayak', 0, 18],
  ['White Durbar', -58, 4],
  ['Market', -35, 15],
  ['Indra Chowk', 62, 1],
  ['Copperware', 60, 0],
  ['Janbahal', 67, 4],
  ['Daura Suruwal', 87, -4],
  ['Balkumari', 78, 1],
  ['Ason Chowk', 108, 8],
  ['Annapurna', 78, -5],
  ['Police post', 168, -13],
  ['Chittadhar', 94, 4],
  ['Bhotahity', 74, -6],
  ['Books', 86, 8],
  ['Skybridge', 147, 2],
  ['Jamal turn · Bus', 72, 8],
  ['Underpass', 19, -23],
  ['Durbar High School', 25, -43],
  ['Rani Pokhari', 23, -24],
  ['Jamal Skybridge', 99, 6],
  ['Bishwo Jyoti Mall', 85, 4],
  ['Rosie', 68, 6],
  ['Mayalu Center', 91, 4],
  ['Mayalu junction', 83, 4],
  ['Ason lane', 160, -7],
  ['Sukra Path', 72, -8],
  ['New Road', 12, 34],
  ['Bishal Bazar', 88, 10],
];
/** On the square map: skip the old skate stop, and places beyond its edge that have no label above. */
const offPlan = (i: number) => i === 1 || !detail[i];

// Keep neighbouring labels on different rows on the small landscape map.
const districtPins = [statue, ...shops, hotelGate, casinoDoor, destinations.at(-1)!];
function districtLabel(d: Place): [string, number, number] {
  if (d === statue) return [d.name, -47, -88];
  if (d === hotelGate) return ['Hotel gate', -7, 66];
  if (d === casinoDoor) return ['Soltini Casino', -10, 56];
  if (d.name === 'Narayanhiti Palace') return ['Narayanhiti', -20, 85];
  const q = shops.find((s) => s.name === d.name)!;
  const row = shops.filter((s) => s.side === q.side).indexOf(q);
  const xOffsets: Record<string, number> = {
    'DUSK TERRACE': -21,
    'PIPAL ARCADE': -26,
    'INDIGO LANE': -30,
    'JUNIPER COURT': -19,
    'EMBER SLICE': 20,
    'CLOUD CUP': 19,
    'DURBAR MALL': 10,
  };
  return [
    q.name.replace('Gamepal ', '').replace(' Coffee', '').replace(' Cafe', ''),
    xOffsets[q.sign] ?? 0,
    q.side * (row % 2 ? 98 : 66),
  ];
}

export function CityMap({
  player,
  ride,
  visit,
  close,
}: {
  player: Point;
  ride: boolean;
  visit: (d: Place) => void;
  close: () => void;
}) {
  const { width, height } = useWindowDimensions(),
    narrow = width < 590;
  const [size, measure] = useState({ width: 0, height: 0 });
  const [query, setQuery] = useState('');
  const [selected, choose] = useState<Place>(
    inSquare(player) ? hillStop : inMarg(player) ? destinations.at(-1)! : maru,
  );
  const [map, zoom] = useState(inMarg(player) ? 'street' : inSquare(player) ? 'square' : 'city');
  const local = map === 'square',
    street = map === 'street';
  const results = places.filter((d) => searchLabel(d).toLowerCase().includes(query.trim().toLowerCase()));
  const route = useMemo(() => {
    const side = Math.sign(player.x - stairAt(-player.z).x) || 1;
    if (player.z < 0 && !inside(player.x, player.z) && selected === hillStop)
      return [player, ...stairPath(player.z, side, true), hillStop];
    const approach = { ...stairApproach, x: side * stairApproach.x };
    const start = player.z < 0 && !inside(player.x, player.z) ? approach : player;
    const points = streetRoute(start, selected === hillStop ? approach : selected, canWalk);
    if (player.z < 0 && !inside(player.x, player.z))
      points.unshift(player, ...stairPath(player.z, side, false), start);
    if (selected === hillStop) points.push(...stairPath(0, side, true), hillStop);
    return points;
  }, [player, selected]);
  const px = (z: number) =>
    street ? 34 + (z - 126) * 2.1 : local ? 38 + (z - squareZ + 91) * 2.32 : 37 + (z - center) * 0.69;
  const py = (x: number) =>
    street
      ? 130 + (x - margX) * 2.12
      : local
        ? 16 + (x - squareX + 590) * 0.98
        : 92 + (x * 161) / (squareX + 145);
  const w = street ? 728 : local ? 710 : 574,
    h = street ? 290 : local ? 804 : 270;
  const scale = Math.min(size.width / w, size.height / h);
  const pins = street ? districtPins : local ? heritageStops : cityPins;
  const go = (d: Place) => visit(d);
  const path = route.map((p, i) => (i ? 'L' : 'M') + px(p.z) + ' ' + py(p.x)).join(' ');

  const caption = ride ? 'Ride' : 'Walk';
  return (
    <View
      accessibilityViewIsModal
      style={[
        styles.card,
        {
          width: Math.min(width * 0.965, 1110),
          height: Math.min(height * 0.95, 620),
          flexDirection: narrow ? 'column-reverse' : 'row',
        },
      ]}
    >
      <View style={[styles.list, narrow ? { height: '45%' } : { width: Math.min(width * 0.34, 318) }]}>
        <TextInput
          accessibilityLabel="Search places"
          placeholder="Search places"
          placeholderTextColor="#c2b9d2"
          style={styles.input}
          value={query}
          onChangeText={(s) => {
            setQuery(s);
            const first = places.find((d) => searchLabel(d).toLowerCase().includes(s.trim().toLowerCase()));
            if (first && s.trim()) {
              choose(first);
              zoom(inMarg(first) ? 'street' : inSquare(first) ? 'square' : 'city');
            }
          }}
        />
        <ScrollView keyboardShouldPersistTaps="handled">
          {!results.length && <Text style={styles.name}>No places found</Text>}
          {results.map((d) => (
            <Pressable
              key={d.name}
              accessibilityRole="button"
              accessibilityLabel={d.name}
              style={[styles.row, d === selected && { backgroundColor: '#443755' }]}
              onPress={() => go(d)}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{d.name}</Text>
                {d.local && <Text style={styles.local}>{d.local}</Text>}
              </View>
              <Text style={styles.distance}>{Math.round(Math.hypot(player.x - d.x, player.z - d.z))} m</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
      <View style={{ flex: 1, padding: 7 }}>
        <View style={styles.top}>
          <Pressable
            accessibilityRole="button"
            onPress={() => zoom(map === 'city' ? 'square' : 'city')}
            style={styles.toggle}
          >
            <Text style={styles.name}>{map !== 'city' ? 'City map' : 'Square map'}</Text>
          </Pressable>
          {!street && (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                if (!inMarg(selected)) choose(statue);
                zoom('street');
              }}
              style={styles.toggle}
            >
              <Text style={styles.name}>Durbar Marg</Text>
            </Pressable>
          )}
          {(street || width > 880) && (
            <Text
              style={[styles.name, { fontFamily: 'Lilita', fontSize: 18, alignSelf: 'center', color: gold }]}
            >
              {street ? 'Durbar Marg' : local ? 'Basantapur' : 'Kathmandu'}
            </Text>
          )}
          <Pressable accessibilityRole="button" onPress={close} style={styles.toggle}>
            <Text style={styles.name}>Close</Text>
          </Pressable>
        </View>
        <View style={{ flex: 1, overflow: 'hidden' }} onLayout={(e) => measure(e.nativeEvent.layout)}>
          <Svg width="100%" height="100%" viewBox={'0 0 ' + w + ' ' + h}>
            <Rect width={w} height={h} fill={ink} />
            {Array.from({ length: local ? 29 : 16 }, (_, i) => (
              <Path
                key={i}
                d={'M0 ' + i * 28 + 'h' + w + 'M' + i * 48 + ' 0v' + h}
                stroke="#1c2435"
                strokeWidth={1}
              />
            ))}
            {street && (
              <G>
                <Rect x={px(gateZ)} y={py(margX - 36)} width={115} height={152} rx={9} fill="#234538" />
                <Rect x={px(palaceZ) - 8} y={py(margX - 30)} width={23} height={127} rx={3} fill="#aa7156" />
                <Rect x={px(margStart)} y={py(margX - 27)} width={113} height={26} fill="#a66b46" />
                <Path
                  d={`M0 ${py(margX + 23)}H${px(130)}Q${px(132)} ${py(margX)} ${px(margStart)} ${py(margX)}H${px(gateZ)}`}
                  fill="none"
                  stroke="#71685d"
                  strokeWidth={45}
                />
                <Path
                  d={`M${px(gateZ)} ${py(margX)}H${px(palaceZ)}M${px(circleZ)} ${py(margX - 31)}V${py(margX + 31)}`}
                  stroke="#b59776"
                  strokeWidth={15}
                />
                <Path
                  d={`M${px(166)} 130H${px(182)}M${px(circleZ + 12)} 130H${px(medianEnd)}`}
                  stroke="#d4bb8c"
                  strokeWidth={3}
                />
                {crossings.map((z) => (
                  <Path
                    key={z}
                    d={`M${px(z)} 108v44`}
                    stroke="#fff0cf"
                    strokeWidth={6}
                    strokeDasharray="2 2"
                  />
                ))}
                {shops.map((q) => (
                  <Rect
                    key={q.name}
                    x={px(q.z - q.width / 2)}
                    y={q.side > 0 ? 159 : 74}
                    width={q.width * 2.1 - 1}
                    height={27}
                    rx={2}
                    fill={q.color}
                    stroke="#b8a082"
                  />
                ))}
                <Rect x={px(hotelZ - 20)} y={159} width={83} height={56} rx={3} fill="#ad7843" />
                <Circle cx={px(hotelZ - .5)} cy={180} r={10} fill="#338dae" stroke="#ffd585" />
                <Path d={`M${px(hotelGate.z)} 154V${py(casinoDoor.x)}`} stroke={paper} strokeWidth={8} />
                <Circle cx={px(squareZ + policePost.z)} cy={130} r={7} fill="#1d58a8" stroke="#f7f3e8" strokeWidth={3} />
                <Circle cx={px(circleZ)} cy={130} r={13} fill="#28513e" stroke="#d4bb8c" strokeWidth={4} />
              </G>
            )}
            {map === 'city' && (
              <>
                {[48, 60, 72, 84].map((r) => (
                  <Circle
                    key={r}
                    cx={px(center)}
                    cy={py(0)}
                    fill="#193534"
                    stroke="#33524a"
                    r={r}
                    opacity={0.6}
                  />
                ))}
                <Rect x={px(bridge.z - 8.5)} y={py(26)} width={12} height={py(212) - py(26)} fill={water} />
                <Path
                  d={
                    'M' +
                    px(center) +
                    ' 92' +
                    stairPath(center, 0, false)
                      .map((p) => 'L' + px(p.z) + ' ' + py(p.x))
                      .join('') +
                    'H' +
                    px(14)
                  }
                  stroke="#71685d"
                  strokeWidth={10}
                />
                <Rect x={px(gateZ)} y={py(margX) - 14} width={48} height={28} fill="#234538" />
                <Rect x={px(palaceZ) - 7} y={py(margX) - 9} width={17} height={18} fill="#aa7156" />
                <Path
                  d={`M${px(margStart - 10)} ${py(margX + 20)}L${px(margStart)} ${py(margX)}H${px(palaceZ)}`}
                  fill="none"
                  stroke="#71685d"
                  strokeWidth={7}
                />
                <Path
                  d={`M${px(margStart)} ${py(margX)}H${px(gateZ)}`}
                  stroke="#dabd86"
                  strokeWidth={1.3}
                  strokeDasharray="6 3"
                />
                {shops.map((q) => (
                  <Rect
                    key={q.name}
                    x={px(q.z - q.width / 2)}
                    y={py(margX) + q.side * 7.6 - 3}
                    width={q.width * 0.69 - 1}
                    height={6}
                    fill={q.color}
                    stroke="#ac9174"
                    strokeWidth={0.45}
                  />
                ))}
                <Rect x={px(hotelZ - 20)} y={py(margX) + 5} width={26} height={9} fill="#bc8454" />
                <Circle
                  cx={px(circleZ)}
                  cy={py(margX)}
                  r={6}
                  fill="#213942"
                  stroke="#978873"
                  strokeWidth={3}
                />
                <Label x={px(307)} y={py(margX) + 53} fill={paper} fontSize={10} textAnchor="middle">
                  DURBAR MARG
                </Label>
              </>
            )}
            {!street && (
              <>
                <Path
                  d={course.map((q, i) => (i ? 'L' : 'M') + px(q.z) + ' ' + py(q.x)).join(' ')}
                  stroke="#a88564"
                  strokeWidth={local ? 22 : 5}
                  fill="none"
                  strokeLinejoin="round"
                />
                {local && (
                  <G>
                    <Path d={`M14 ${py(squareX - 393)}h100`} stroke="#414451" strokeWidth={14} />
                    <Path d={`M14 ${py(squareX - 393)}h100`} stroke={paper} strokeDasharray="6 4" />
                    <Path
                      d={`M${px(squareZ + bridgeZ)} ${py(squareX + foot)}V${py(squareX + farFoot)}`}
                      stroke={gold}
                      strokeWidth={10}
                    />
                    {[police, whiteShrine].map(({ x, z }) => (
                      <Circle key={x} cx={px(squareZ + z)} cy={py(squareX + x)} r={4} fill={gold} />
                    ))}
                  </G>
                )}
                <Rect
                  x={px(squareZ + pond.z - pond.depth / 2)}
                  y={py(squareX + pond.x - pond.width / 2)}
                  width={px(pond.depth) - px(0)}
                  height={py(pond.width) - py(0)}
                  fill={water}
                  stroke="#8fb4ac"
                />
                {streetBlocks.map(([x, z, u, v], i) => (
                  <Rect
                    key={i}
                    x={px(z)}
                    y={py(x)}
                    width={px(v) - px(z)}
                    height={py(u) - py(x)}
                    fill="#665449"
                    stroke="#a08967"
                    strokeWidth={0.65}
                  />
                ))}
                <Rect
                  x={px(squareZ + terrace.start)}
                  y={py(squareX + terrace.left)}
                  width={px(terrace.end) - px(terrace.start)}
                  height={py(terrace.right) - py(terrace.left)}
                  fill="#a3503b"
                />
                {[...buildings, ...palaceWings, ...wallBlocks, ...monuments].map(([x, z, a, b], i) => (
                  <Rect
                    key={i}
                    x={px(squareZ + z - b / 2)}
                    y={py(squareX + x - a / 2)}
                    width={px(b) - px(0)}
                    height={py(a) - py(0)}
                    fill={
                      i < buildings.length + palaceWings.length + wallBlocks.length ? '#3b2d34' : '#994a36'
                    }
                    stroke="#c98957"
                    strokeWidth={1.1}
                  />
                ))}
                {local &&
                  [pavilion, stoneTemple, janbahalPagoda, annapurna, smallTemple, balkumari].map(
                    ({ x, z }, i) => (
                      <Rect
                        key={x}
                        x={px(squareZ + z) - (i ? 8 : 10)}
                        y={py(squareX + x) - (i ? 5 : 6)}
                        width={i ? 16 : 20}
                        height={i ? 10 : 12}
                        fill={i === 1 ? '#524b4a' : '#9a292b'}
                        stroke={gold}
                        strokeWidth={1}
                      />
                    ),
                  )}
                {local &&
                  monuments.map(([x, z, a, b, n]) => (
                    <G
                      key={x + ',' + z}
                      transform={'translate(' + px(z + squareZ) + ' ' + py(x + squareX) + ')'}
                    >
                      {Array.from({ length: n }, (_, i) => (
                        <Rect
                          key={i}
                          x={-b * (2.17 - 0.52 * i)}
                          y={-a * (0.87 - 0.21 * i)}
                          width={b * (4.34 - 1.04 * i)}
                          height={a * (1.74 - 0.42 * i)}
                          fill="#663532"
                          stroke={gold}
                          strokeWidth={0.9}
                        />
                      ))}
                      <Circle r={2.2} fill={gold} />
                    </G>
                  ))}
                {local &&
                  stalls.map(([x, z]) => (
                    <Circle
                      key={x + ',' + z}
                      cx={px(z + squareZ)}
                      cy={py(x + squareX)}
                      r={4}
                      fill="#f89b52"
                    />
                  ))}
              </>
            )}
            <G transform={'translate(' + (w - 26) + ' 27)'}>
              <Path d="M0 -11 L6 7 L0 4 L-6 7 Z" fill={gold} />
              <Label y={20} textAnchor="middle" fontSize={12} fill={paper}>
                N
              </Label>
            </G>
            {local && (
              <G>
                <Path
                  d={`M${px(squareZ + pond.z)} ${py(squareX + pond.x)}V${py(squareX - 403)}`}
                  stroke={paper}
                  strokeWidth={3}
                />
                <Circle cx={px(squareZ + pond.z)} cy={py(squareX + pond.x)} r={6} fill={paper} />
                <Path
                  d={flights
                    .map(([x, z], i) => {
                      const pad = landings[Math.floor(i / 2)];
                      return `M${px(squareZ + z)} ${py(squareX + x)}L${px(squareZ + pad.z)} ${py(squareX + pad.x)}L${px(squareZ + pier.z)} ${py(squareX + pier.x)}`;
                    })
                    .join(' ')}
                  stroke={gold}
                  strokeWidth={4}
                  fill="none"
                />
              </G>
            )}
            {path && (
              <Path d={path} stroke={gold} strokeWidth={local ? 4 : 3} strokeLinejoin="round" fill="none" />
            )}
            {pins.map((d, i) => {
              if (local && offPlan(i)) return null;
              const x = px(d.z),
                y = py(d.x);
              const [label, offset, dy] = street
                ? districtLabel(d)
                : local
                  ? detail[i]
                  : ([
                      marks[i],
                      [0, -2, -49, 0, -47, -10, 19, 0, 23][i],
                      [-18, -18, -52, 15, 28, 27, 26, -20, -26][i],
                    ] as const);
              const tx = Math.max(label.length * 3.7, Math.min(w - label.length * 3.7, x + offset));
              return (
                <G key={d.name}>
                  {(local || street) && (
                    <Path
                      d={`M${x} ${y}L${tx} ${y + dy - 3}`}
                      stroke={paper}
                      opacity={0.42}
                      strokeWidth={1}
                    />
                  )}
                  <Circle
                    cx={x}
                    cy={y}
                    r={7}
                    fill={selected.name === d.name ? gold : '#d05b3c'}
                    stroke={paper}
                    strokeWidth={1.5}
                  />
                  <Rect
                    x={tx - label.length * 3.7}
                    y={y + dy - 11}
                    width={label.length * 7.4}
                    height={16}
                    rx={4}
                    fill={ink}
                    opacity={0.94}
                  />
                  <Label
                    x={tx}
                    y={y + dy + 1}
                    textAnchor="middle"
                    fontSize={12}
                    fill={paper}
                    fontWeight="bold"
                  >
                    {label}
                  </Label>
                </G>
              );
            })}
            <Circle
              cx={px(selected.z)}
              cy={py(selected.x)}
              r={10}
              fill="none"
              stroke={gold}
              strokeWidth={1.7}
            />
            <Circle
              cx={px(player.z)}
              cy={py(player.x)}
              r={5.7}
              fill="#44c9fd"
              stroke="white"
              strokeWidth={2}
            />
          </Svg>
          {scale > 0 &&
            pins.map((d, i) => {
              if (local && offPlan(i)) return null;
              const [, dx, dy] = street ? districtLabel(d) : (['', 0, 0] as const);
              return (
                <Pressable
                  key={d.name}
                  accessibilityRole="button"
                  accessibilityLabel={'Preview ' + d.name}
                  onPress={() => choose(d)}
                  style={{
                    position: 'absolute',
                    width: 44,
                    height: 44,
                    left: size.width / 2 + (px(d.z) + dx - w / 2) * scale - 22,
                    top: size.height / 2 + (py(d.x) + dy - h / 2) * scale - 22,
                  }}
                />
              );
            })}
        </View>
        <Pressable accessibilityRole="button" onPress={() => go(selected)} style={styles.go}>
          <Text style={styles.action}>
            {selected === hillStop ? 'Climb to Swayambhu' : caption + ' to ' + selected.name}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  card: { backgroundColor: ink, overflow: 'hidden', borderWidth: 1.5, borderColor: gold, borderRadius: 19 },
  list: { backgroundColor: dusk.ink, padding: 9, gap: 6 },
  top: { flexDirection: 'row', justifyContent: 'space-between' },
  toggle: {
    paddingHorizontal: 11,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#33314e',
  },
  input: {
    borderColor: '#817590',
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 13,
    minHeight: 44,
    color: paper,
    fontSize: 15,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderBottomWidth: 1,
    borderColor: '#3c3850',
    padding: 9,
    minHeight: 49,
  },
  name: { color: paper, fontWeight: '700', fontSize: 14 },
  local: { color: '#cebfa9', fontSize: 13 },
  distance: { color: gold, fontSize: 13 },
  go: {
    backgroundColor: gold,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 44,
    justifyContent: 'center',
  },
  action: { textAlign: 'center', fontWeight: '800', color: ink, fontSize: 15 },
});
