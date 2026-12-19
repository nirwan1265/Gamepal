import { GameShop } from './GameShop';
import type { Game } from '../data/games';
import { useProgress } from './ProgressProvider';
import { StarPacks } from './TrainingPanel';
import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { TableDesignPicker } from '../components/TableDesignPicker';
import { Lettering, Raised, s } from './Arcade';
import { rays } from './art';
import { backs, boards, packs, skins, type Currency, type SkinId } from './shop';
import { cardBacks, icons, packArt, shopIcon } from './shopArt';
import { useWallet } from './WalletProvider';

const tabs = { games:'Games', skins: 'Skins', tables: 'Tables', coins: 'Coins', cash: 'Cash', stars: 'Stars' };
export type ShopTab = keyof typeof tabs;
const num = (v: number) => v.toLocaleString('en-US');
const gold = '#ffda49';
const mint = '#67ffca';

export function Balances({ open, small }: { open: (tab: Currency | 'stars') => void; small?: boolean }) {
  const { wallet, ready } = useWallet();
  const tiny = useWindowDimensions().width < 460;
  const { data: { training } } = useProgress();
  return <View style={[styles.balances, tiny && { gap: 3 }]}>
    {(['coins', 'cash', 'stars'] as const).map(kind => {
      const value = ready ? num(kind === 'stars' ? training.stars : wallet[kind]) : '…';
      return <Pressable key={kind} accessibilityRole="button" accessibilityLabel={tabs[kind] + ' ' + value + ', add ' + kind}
        style={({ pressed }) => [styles.balance, tiny && { gap: 2 }, pressed && s.pressed]} onPress={() => open(kind)}>
        {kind === 'stars' ? <Text style={{ fontSize: tiny ? 20 : small ? 26 : 32, color: gold, marginLeft: 3 }}>★</Text>
          : <Image source={icons[kind]} resizeMode="contain" style={tiny ? {width: 23, height: 23} : small ? styles.smallIcon : styles.icon} />}
        <Text style={[s.type, { fontSize: tiny ? 14 : small ? 17 : 20 }]}>{value}</Text>
        <View style={[styles.plus, tiny && {width:22}, kind === 'cash' && styles.cashPlus, kind === 'stars' && { backgroundColor: '#c7acff', borderBottomColor: '#9165e8' }]}>
          <Text style={styles.sign}>+</Text>
        </View>
      </Pressable>;
    })}
  </View>;
}

function Preview({ id }: { id: SkinId }) {
  if (id === 'classic' || id === 'frost' || id === 'nova') {
    return <View style={styles.fan}>
      {[-1,0,1].map(i => <View key={i} style={[styles.card, { transform: [
        { translateX: i * 19 }, { translateY: Math.abs(i) * 4 }, { rotate: i * 14 + 'deg' },
      ] }]}>
        {id === 'classic' ? <Text style={styles.mark}>G</Text> :
          <Image source={cardBacks[id]} style={s.fill} />}
      </View>)}
    </View>;
  }
  const board = boards[id];
  return <View style={[styles.board, { borderColor: board.frame }]}>
    {Array.from({ length: 64 }, (_, i) => <View key={i} style={{ width: '12.5%', height: '12.5%',
      backgroundColor: (Math.floor(i / 8) + i) % 2 ? board.dark : board.light }} />)}
  </View>;
}

type Detail = { skin: SkinId } | { currency: Currency; index: number };

export function Shop({ initial, game, close }: { initial: ShopTab; game?:Game; close: () => void }) {
  const [selectedGame,chooseGame] = useState(game);
  const { wallet, ready, failed, busy, select } = useWallet();
  const [tab, setTab] = useState(initial);
  const [detail, setDetail] = useState<Detail>();
  const { width, height, fontScale } = useWindowDimensions();
  const { left, right } = useSafeAreaInsets();
  const space = Math.min(900, width - left - right - 16);
  const narrow = space < 540 * fontScale;
  const short = height < 420;
  const columns = space >= 740 * fontScale ? 6 : space >= 370 * fontScale ? 3 : space >= 260 * fontScale ? 2 : 1;
  const itemWidth = Math.floor((space - 30 - 8 * (columns - 1)) / columns);
  const change = (next: ShopTab) => { setDetail(undefined); setTab(next); };
  const dismiss = () => detail ? setDetail(undefined) : tab==='games' && selectedGame && !game ? chooseGame(undefined) : close();

  function item(id: SkinId) {
    const { name, cost, currency } = skins[id];
    const active = wallet.back === id || wallet.board === id;
    const owned = wallet.owned.includes(id);
    return <Pressable key={id} disabled={!ready || busy || active} accessibilityRole="button" accessibilityState={{ selected: active }}
      accessibilityLabel={name + ', ' + (active ? 'equipped' : owned ? 'equip' : num(cost) + ' ' + currency)}
      onPress={() => owned ? select(id) : setDetail({ skin: id })}
      style={({ pressed }) => [styles.item, { width: itemWidth }, active && styles.active, pressed && s.pressed]}>
      <Text style={[s.type, styles.name]}>{name}</Text>
      <View style={styles.art}><Preview id={id} /></View>
      <View style={[styles.price, active && styles.used]}>
        {!owned && <Image source={icons[currency]} style={styles.priceIcon} />}
        <Text style={[s.type, styles.priceText]}>{active ? '✓ Equipped' : owned ? 'Equip' : num(cost)}</Text>
      </View>
    </Pressable>;
  }

  function review(choice: Detail) {
    const id = 'skin' in choice ? choice.skin : undefined;
    const skin = id ? skins[id] : undefined;
    const currency = 'currency' in choice ? choice.currency : skins[choice.skin].currency;
    const pack = 'index' in choice ? packs[currency][choice.index] : undefined;
    const affordable = !!skin && wallet[currency] >= skin.cost;
    return <View style={styles.review}>
      {id && <Preview id={id} />}
      {'index' in choice && <Image source={packArt[currency][choice.index]} resizeMode="contain" style={styles.bigArt} />}
      <View style={styles.info}>
        <Text style={s.label}>{skin?.name ?? (pack && num(pack.amount) + ' ' + tabs[currency])}</Text>
        {pack && <Text style={s.copy}>${pack.usd} USD · Preview only. Purchases aren’t available yet.</Text>}
        {skin && <Text style={s.copy}>{affordable
          ? 'Balance after purchase · ' + num(wallet[currency] - skin.cost) + ' ' + currency
          : 'You need ' + num(skin.cost - wallet[currency]) + ' more ' + currency + '.'}</Text>}
        <View style={styles.actions}>
          <Raised label={skin ? 'Cancel' : 'Back to packs'} color="#5640bf" onPress={() => setDetail(undefined)} style={styles.action}>
            <Lettering size={17}>{skin ? 'Cancel' : 'Back to packs'}</Lettering>
          </Raised>
          {id && skin && (affordable ?
            <Raised label={'Buy and equip ' + skin.name + ' for ' + skin.cost + ' ' + currency} color="#14805f"
              style={styles.action} onPress={() => { select(id); setDetail(undefined); }}>
              <Lettering size={17}>{'Buy & equip · ' + num(skin.cost) + ' ' + currency}</Lettering>
            </Raised> :
            <Raised label={'View ' + currency + ' packs'} color="#246adc" style={styles.action} onPress={() => change(currency)}>
              <Lettering size={17}>{tabs[currency] + ' packs'}</Lettering>
            </Raised>)}
        </View>
      </View>
    </View>;
  }

  return <Modal supportedOrientations={['landscape','portrait']} visible transparent animationType="fade" onRequestClose={dismiss}>
    <SafeAreaView style={[s.dimmer, styles.dimmer]}>
      <Pressable accessibilityLabel="Dismiss" style={StyleSheet.absoluteFill} onPress={dismiss} />
      <View accessibilityViewIsModal style={[s.dialog, styles.dialog, { width: space }]}>
        <View style={styles.header}>
          {!narrow && <View style={styles.brand}>
            <Image source={shopIcon} style={styles.icon} />
            <Lettering size={25}>Shop</Lettering>
          </View>}
          <Balances open={change} small={narrow} />
          <Raised label="Close shop" color="#da315f" onPress={close} style={s.square}><Text style={s.icon}>×</Text></Raised>
        </View>
        <ScrollView key={detail ? 'review' : tab + (selectedGame?.slug ?? '')} contentContainerStyle={styles.content}>
          {failed && <Text accessibilityRole="alert" style={s.copy}>{ready ? 'Couldn’t save. Your balance hasn’t changed.' : 'Wallet unavailable. Reopen the app to try again.'}</Text>}
          {detail ? review(detail) : <>
            <View style={styles.tabs}>
              {(Object.keys(tabs) as ShopTab[]).map(key =>
                <Pressable key={key} accessibilityRole="button" accessibilityLabel={tabs[key]} accessibilityState={{ selected: tab === key }}
                  style={[styles.tab, space < 405 * fontScale && {flexBasis:'33.33%'}, tab === key && styles.chosen]} onPress={() => change(key)}>
                  <Text style={[s.type, styles.tabLabel, tab === key && styles.dark]}>{tabs[key]}</Text>
                </Pressable>)}
            </View>
            {tab === 'games' ? <GameShop game={selectedGame} choose={chooseGame} item={item}/> : tab === 'stars' ? <StarPacks /> : tab === 'tables' ? <TableDesignPicker shop /> : tab === 'skins' ?
              <View style={styles.grid}>
                {([backs, boards] as const).map(group => <View key={group === backs ? 'back' : 'board'}
                  style={{ width: columns === 6 ? itemWidth * 3 + 16 : '100%', gap: 6 }}>
                  <Text style={s.label}>{group === backs ? 'Card backs' : 'Chessboards'}</Text>
                  <View style={styles.grid}>{(Object.keys(group) as SkinId[]).map(item)}</View>
                </View>)}
              </View> :
              <>
                <View style={styles.grid}>
                  {packs[tab].map(({ usd, amount }, index) =>
                    <Pressable key={usd} accessibilityRole="button" accessibilityLabel={'Preview ' + num(amount) + ' ' + tab + ' for $' + usd}
                      style={({ pressed }) => [styles.item, tab === 'cash' && styles.cash, { width: itemWidth }, pressed && s.pressed]}
                      onPress={() => setDetail({ currency: tab, index })}>
                      <View style={[styles.art, short && styles.shortArt]}>
                        <Image source={rays} style={styles.rays} />
                        <Image source={packArt[tab][index]} resizeMode="contain" style={s.fill} />
                      </View>
                      <Text style={[s.type, styles.amount, { color: tab === 'coins' ? gold : mint }]}>{num(amount)}</Text>
                      <View style={styles.price}><Text style={[s.type, styles.priceText]}>${usd} USD</Text></View>
                    </Pressable>)}
                </View>
                <Text style={styles.note}>Price preview only · Purchases aren’t available yet.</Text>
              </>}
          </>}
        </ScrollView>
      </View>
    </SafeAreaView>
  </Modal>;
}

const styles = StyleSheet.create({
  dimmer: { padding: 8 },
  dialog: { maxWidth: 900, maxHeight: '100%', backgroundColor: '#20134e' },
  header: { backgroundColor: '#482797', flexDirection: 'row', paddingHorizontal: 9, paddingVertical: 4,
    alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  balances: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
  balance: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingRight: 4, paddingLeft: 1,
    minHeight: 44, borderRadius: 24, borderWidth: 2, borderColor: '#7464D2', backgroundColor: '#1E154E' },
  icon: { width: 41, height: 41 },
  smallIcon: { width: 32, height: 32 },
  plus: { width: 27, height: 28, justifyContent: 'center', borderRadius: 10,
    borderBottomWidth: 3, backgroundColor: gold, borderBottomColor: '#EF8B14' },
  cashPlus: { backgroundColor: mint, borderBottomColor: '#05A48D' },
  sign: { fontSize: 23, fontWeight: '900', textAlign: 'center', lineHeight: 25, color: '#24154c' },
  content: { paddingHorizontal: 12, paddingTop: 6, paddingBottom: 10, gap: 8 },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', alignSelf: 'center', width: '100%', maxWidth: 500, backgroundColor: '#110c38', borderRadius: 16 },
  tab: { flex: 1, minWidth: 60, minHeight: 44, borderRadius: 16, justifyContent: 'center' },
  tabLabel: { fontSize: 17 },
  chosen: { backgroundColor: gold, borderBottomColor: '#f49820', borderBottomWidth: 3 },
  dark: { color: '#24154c' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  item: { borderRadius: 17, overflow: 'hidden', borderWidth: 2, borderColor: '#7153c7', backgroundColor: '#3d2681',
    gap: 4, padding: 6, alignItems: 'center', justifyContent: 'space-between' },
  cash: { backgroundColor: '#203d7d', borderColor: '#468cca' },
  active: { borderColor: gold },
  art: { width: '100%', height: 85, alignItems: 'center', justifyContent: 'center' },
  shortArt: { height: 60 },
  rays: { position: 'absolute', width: 155, height: 155, opacity: .38 },
  amount: { fontSize: 23 },
  price: { width: '100%', minHeight: 32, borderRadius: 11, paddingVertical: 3, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', backgroundColor: '#295ed1', borderColor: '#6ea9fa', borderWidth: 1.5, gap: 3 },
  used: { backgroundColor: '#21154f', borderColor: '#ffd655' },
  priceText: { fontSize: 16, flexShrink: 1 },
  priceIcon: { width: 23, height: 23 },
  note: { fontSize: 14, fontWeight: '600', color: '#d9d2ff', textAlign: 'center' },
  name: { fontSize: 17 },
  fan: { height: 80, width: 92, alignItems: 'center', justifyContent: 'center' },
  card: { position: 'absolute', height: 64, width: 46, justifyContent: 'center', alignItems: 'center',
    backgroundColor: '#A93831', borderColor: '#ffdc77', borderWidth: 1.5, borderRadius: 6, overflow: 'hidden' },
  mark: { color: 'white', fontSize: 24, fontWeight: '900' },
  board: { width: 78, height: 78, borderWidth: 4, borderRadius: 6, flexDirection: 'row', flexWrap: 'wrap', transform: [{ rotate: '-6deg' }] },
  review: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, paddingHorizontal: 6, gap: 16 },
  bigArt: { width: 150, height: 100 },
  info: { flexGrow: 1, flexBasis: 220, maxWidth: 460, gap: 8 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  action: { paddingHorizontal: 11 },
});
