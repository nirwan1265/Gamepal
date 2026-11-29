import { ResultDetails, ResultPanel, TurnPanel } from '@/src/components/GamePanels';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { useInitialSolo } from '@/src/hooks/useInitialSolo';
import { Stack, useFocusEffect } from 'expo-router';
import * as Crypto from 'expo-crypto';
import { useCallback, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PlayingCard } from '@/src/components/PlayingCard';
import { CardDealMotion } from '@/src/components/CardDealMotion';
import { CardTransfer, type CardAnchor } from '@/src/components/marriage/CardTransfer';
import { sortMarriageHand } from '@/src/games/marriage/deck';
import { describeTransfer, GROUP_CARD_GAP, GROUP_GAP, GROUP_INSET, GROUP_WIDTH, handCardAnchor, type MarriageTransfer } from '@/src/games/marriage/presentation';
import { finalGroupLabel, getMaalRole, maalRoleLabel } from '@/src/games/marriage/rules';
import {createRound, playMarriage, type Round, type MarriageAction} from '@/src/games/marriage/engine';
import {chooseMarriageAction, observeMarriage, type Difficulty} from '@/src/games/marriage/computer';

type Playback = { before: Round; after: Round; transfer: MarriageTransfer };

export default function MarriagePlayScreen() {
  const [playerCount, setPlayerCount] = useState(2);
  const [names, setNames] = useState(['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5']);
  const [startingBalanceInput, setStartingBalanceInput] = useState('1000');
  const [stakeInput, setStakeInput] = useState('1');
  const [wallets, setWallets] = useState<number[]>([]);
  const [round, setRound] = useState<Round>();
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);
  const [groupMessage, setGroupMessage] = useState<string>();
  const [showOpeningGroups, setShowOpeningGroups] = useState(false);

  const initialSolo = useInitialSolo();
  const { cue } = useGameFeedback();
  const [solo,setSolo]=useState(initialSolo);
  const [difficulty,setDifficulty]=useState<Difficulty>('easy');
  const [botError,setBotError]=useState('');
  const [retry,setRetry]=useState(0);
  const [dealing, setDealing] = useState<Round>();
  const dealRef = useRef<Round | null>(null);
  const [playback, setPlayback] = useState<Playback>();
  const moveRef = useRef<Playback | null>(null);
  const lastAccepted = useRef<Round | null>(null);
  const anchors = useRef(new Map<string, CardAnchor>());
  const openingStrip = useRef<ComponentRef<typeof ScrollView>>(null);
  const finalStrip = useRef<ComponentRef<typeof ScrollView>>(null);
  const botTurn=!!round&&round.winnerId===undefined&&solo&&round.currentPlayer!==0;
  const moving = !!playback;

  function anchor(key: string) {
    return (view: CardAnchor | null) => {
      if (view) anchors.current.set(key, view);
      else anchors.current.delete(key);
    };
  }
  const finishDeal = useCallback(() => {
    if (!dealRef.current) return;
    setRound(dealRef.current);
    dealRef.current = null;
    setDealing(undefined);
  }, []);
  const commit = useCallback((before: Round, after: Round) => {
    if (after.result) setWallets(after.result.map(row => row.closingBalance));
    setRound(current => current === before ? after : current);
    setSelectedCardIds([]);
    setGroupMessage(undefined);
    setBotError('');
    if (after.currentPlayer !== before.currentPlayer) setShowOpeningGroups(false);
  }, []);
  const finishMove = useCallback((finished?: MarriageTransfer) => {
    const accepted = moveRef.current;
    if (!accepted || (finished && accepted.transfer !== finished)) return;
    moveRef.current = null;
    commit(accepted.before, accepted.after);
    setPlayback(undefined);
  }, [commit]);
  useFocusEffect(useCallback(() => () => {
    finishDeal();
    finishMove();
  }, [finishDeal, finishMove]));

  const accept = useCallback((before: Round, action: MarriageAction, showHand: boolean) => {
    if (dealRef.current || moveRef.current || lastAccepted.current === before) return;
    const after = playMarriage(before, action, {
      randomIndex: secureRandomIndex, balances: wallets, stake: Math.max(0.01, Number(stakeInput) || 1),
    });
    cue('card');
    const transfer = describeTransfer(before, after, action, showHand);
    lastAccepted.current = before;
    if (transfer) {
      const pending = { before, after, transfer };
      moveRef.current = pending;
      setGroupMessage(undefined);
      setPlayback(pending);
    } else {
      commit(before, after);
    }
  }, [commit, wallets, stakeInput, cue]);

  useFocusEffect(useCallback(()=>{
    if(!round||!botTurn||moving||dealing||botError)return;
    const timer=setTimeout(()=>{try{
      const action=chooseMarriageAction(observeMarriage(round),difficulty);
      accept(round, action, false);
    }catch(e){setBotError((e as Error).message);}},550);
    return ()=>clearTimeout(timer);
  },[round,botTurn,difficulty,accept,retry,moving,dealing,botError]));

  const activePlayer = round?.players[round.currentPlayer];
  const activeHand = useMemo(() => sortMarriageHand(activePlayer?.hand ?? []), [activePlayer?.hand]);
  const selectedCards = activeHand.filter((card) => selectedCardIds.includes(card.id));

  function updateName(index: number, value: string) {
    setNames((current) => current.map((name, nameIndex) => nameIndex === index ? value : name));
  }

  function startRound(preserveWallets = false) {
    if (dealRef.current || moveRef.current) return;
    const startingBalance = Math.max(0, Number(startingBalanceInput) || 0);
    if (!preserveWallets) setWallets(Array.from({ length: playerCount }, () => startingBalance));
    const seats = Array.from({ length: playerCount }, (_, i) => solo
      ? i === 0 ? 'You' : `Computer ${i}`
      : names[i].trim() || `Player ${i + 1}`);
    const next = createRound(seats);
    cue('card');
    dealRef.current = next;
    setDealing(next);
    setBotError('');
    setSelectedCardIds([]);
    setGroupMessage(undefined);
    setShowOpeningGroups(false);
  }

  function act(action:MarriageAction){
    if (!round?.handVisible || botTurn || moving) return;
    try { accept(round, action, true); }
    catch(e) { setGroupMessage((e as Error).message); }
  }
  function drawFromStock(){act({type:'draw',source:'stock'});}
  function drawFromDiscard(){act({type:'draw',source:'discard'});}
  function discardSelected(){if(selectedCardIds.length===1)act({type:'discard',id:selectedCardIds[0]});}
  function toggleCard(cardId:string){setSelectedCardIds(current=>current.includes(cardId)?current.filter(id=>id!==cardId):[...current,cardId]);setGroupMessage(undefined);}
  function stageOpeningGroup(){act({type:'group',ids:selectedCardIds});}
  function stageFinalGroup(){act({type:'group',ids:selectedCardIds});}
  function declareOpening(){act({type:'see-maal'});}
  function declareWin(){act({type:'win'});}

  const transferLayer = playback && <CardTransfer transfer={playback.transfer} anchors={anchors.current} onComplete={finishMove}/>;
  const discardLifted = playback?.transfer.liftDiscard;

  if (dealing) {
    return <SafeAreaView style={styles.handoff} edges={['bottom']}>
      <Stack.Screen options={{ title: 'Marriage table' }}/>
      <CardDealMotion names={dealing.players.map(player => player.name)} cardsPerSeat={21} packetSize={3} onComplete={finishDeal}/>
    </SafeAreaView>;
  }

  if (!round) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <Stack.Screen options={{ title: 'Marriage table' }} />
        <ScrollView contentContainerStyle={styles.setup}>
          <Text style={styles.eyebrow}>{solo?'SOLO PRACTICE':'LOCAL PASS & PLAY'}</Text>
          <Pressable accessibilityRole="button" style={styles.secondaryButton} onPress={()=>setSolo(v=>!v)}><Text style={styles.secondaryButtonText}>{solo?'Solo · switch to local multiplayer':'Local multiplayer · switch to solo'}</Text></Pressable>
          {solo&&<><Pressable accessibilityRole="button" style={styles.secondaryButton} onPress={()=>setDifficulty(v=>v==='easy'?'medium':v==='medium'?'hard':'easy')}><Text style={styles.secondaryButtonText}>Difficulty: {difficulty} · tap to change</Text></Pressable><Text style={styles.lead}>You and 1–4 computers. Easy practices basic groups; Medium preserves useful cards; Hard searches competing group combinations. Computers cannot see your hand or hidden maal.</Text></>}
          <Text style={styles.title}>Set the table</Text>
          <Text style={styles.lead}>Choose 2–5 players. Everyone receives 21 cards from three complete decks.</Text>

          <View style={styles.counterCard}>
            <Pressable accessibilityLabel="Remove player" style={styles.counterButton} onPress={() => setPlayerCount((count) => Math.max(2, count - 1))}><Text style={styles.counterButtonText}>−</Text></Pressable>
            <View><Text style={styles.counterNumber}>{playerCount}</Text><Text style={styles.counterLabel}>PLAYERS</Text></View>
            <Pressable accessibilityLabel="Add player" style={styles.counterButton} onPress={() => setPlayerCount((count) => Math.min(5, count + 1))}><Text style={styles.counterButtonText}>+</Text></Pressable>
          </View>

          <View style={styles.nameList}>
            {!solo&&Array.from({ length: playerCount }, (_, index) => (
              <TextInput key={index} value={names[index]} onChangeText={(value) => updateName(index, value)} maxLength={18} selectTextOnFocus style={styles.nameInput} accessibilityLabel={`Player ${index + 1} name`} />
            ))}
          </View>

          <View style={styles.moneySetup}>
            <View style={styles.moneyField}><Text style={styles.moneyLabel}>STARTING PLAY MONEY</Text><View style={styles.moneyInputRow}><Text style={styles.moneyPrefix}>$</Text><TextInput value={startingBalanceInput} onChangeText={setStartingBalanceInput} keyboardType="decimal-pad" style={styles.moneyInput} accessibilityLabel="Starting play money" /></View></View>
            <View style={styles.moneyField}><Text style={styles.moneyLabel}>DOLLARS PER POINT</Text><View style={styles.moneyInputRow}><Text style={styles.moneyPrefix}>$</Text><TextInput value={stakeInput} onChangeText={setStakeInput} keyboardType="decimal-pad" style={styles.moneyInput} accessibilityLabel="Dollars per point" /></View></View>
          </View>
          <Text style={styles.playMoneyNote}>Play money only—no deposits, withdrawals, or real-money value.</Text>

          <View style={styles.deckPreview}>
            <PlayingCard faceDown compact />
            <View style={styles.deckCopy}><Text style={styles.deckTitle}>Three decks. 156 cards.</Text><Text style={styles.deckText}>A fresh Fisher–Yates shuffle is created for every round.</Text></View>
          </View>

          <Pressable accessibilityRole="button" style={styles.primaryButton} onPress={() => startRound(false)}><Text style={styles.primaryButtonText}>Shuffle & deal</Text></Pressable>
          <Text style={styles.prototypeNote}>Bhoos/Pagat preset. Winning and maal settle against each player’s local play-money wallet.</Text>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (round.winnerId !== undefined) {
    const winner = round.players.find(player => player.id === round.winnerId)!;
    const score = round.result?.find(row => row.id === winner.id);
    const winningGroups = [...winner.openingGroups, ...winner.finalGroups];
    return (
      <SafeAreaView style={styles.resultPage} edges={['bottom']}>
        <Stack.Screen options={{ title: 'Round complete' }} />
        <ScrollView contentContainerStyle={styles.resultContent}>
          <ResultPanel title={`${winner.name} wins!`} detail={`Valid declaration · ${winningGroups.length} groups`}
            score={score && `${formatMoney(score.change, true)} this round · ${score.maalPoints} maal`}>
            <View style={styles.winningGroups}>
              {winningGroups.map((group, index) => <View key={index} style={styles.winningGroup}>
                {group.cards.map(card => <Text key={card.id} style={[styles.winningCard, (card.suit === 'hearts' || card.suit === 'diamonds') && styles.negative]}>{card.rank}{resultSuits[card.suit]}</Text>)}
              </View>)}
            </View>
          </ResultPanel>
          <ResultDetails label="Round ledger and maal breakdown">
            <Text style={styles.settlementNote}>Pagat settlement · {formatMoney(Math.max(0.01, Number(stakeInput) || 1))} per point</Text>
          <View style={styles.scoreTable}>
            <View style={styles.scoreHeader}><Text style={[styles.scoreCell, styles.scoreName]}>Player</Text><Text style={styles.scoreCell}>Maal</Text><Text style={styles.scoreCell}>Round</Text><Text style={styles.scoreCell}>Balance</Text></View>
            {round.result?.map((row) => (
              <View key={row.id} style={styles.scoreEntry}>
                <View style={styles.scoreRow}>
                  <View style={styles.scoreName}><Text style={styles.scorePlayer}>{row.name}{row.id === round.winnerId ? ' · Winner' : ''}</Text><Text style={styles.scoreSeen}>{row.hasSeenMaal ? 'Seen maal' : 'Unseen maal'}</Text></View>
                  <Text style={styles.scoreCell}>{row.maalPoints}</Text>
                  <Text style={[styles.scoreCell, row.change >= 0 ? styles.positive : styles.negative]}>{formatMoney(row.change, true)}</Text>
                  <Text style={styles.scoreCell}>{formatMoney(row.closingBalance)}</Text>
                </View>
                <Text style={styles.breakdownText}>{row.breakdown.length ? row.breakdown.map((item) => `${item.label} ×${item.count} = ${item.points}`).join('  +  ') : 'No counted maal (unseen maal is murdered in this preset).'}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.settlementNote}>Settlement uses total maal plus the 3-point seen / 10-point unseen winner payment. Opening tunnella bonuses are counted; alternate Murder/Kidnap presets remain future options.</Text>
          </ResultDetails>
          <Pressable style={styles.goldButton} onPress={() => startRound(true)}><Text style={styles.goldButtonText}>Next round · keep balances</Text></Pressable>
          <Pressable style={styles.newTableButton} onPress={() => setRound(undefined)}><Text style={styles.newTableText}>New table · reset balances</Text></Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (botTurn) return <SafeAreaView style={styles.handoff} edges={['bottom']}>
    <Stack.Screen options={{ title: 'Marriage · computer turn' }}/>
    <View ref={anchor('table')} collapsable={false} style={styles.computerTable}>
      <Text accessibilityLiveRegion="polite" style={styles.handoffName}>{activePlayer?.name} · {botError ? 'Paused' : moving ? 'Playing…' : 'Thinking…'}</Text>
      <Text style={styles.handoffText}>{difficulty} · {activePlayer?.openingGroups.length}/3 opening groups · {activePlayer?.finalGroups.length} final groups · {activePlayer?.hasSeenMaal ? 'Maal seen' : 'Maal not yet seen'}</Text>
      <View style={styles.computerPiles}>
        <View style={styles.computerPile}>
          <View ref={anchor('stock')} collapsable={false} style={styles.cardWell}>{round.stock.length > 0 && <PlayingCard compact faceDown/>}</View>
          <Text style={styles.pileLabel}>Stock</Text>
        </View>
        <View style={styles.computerPile}>
          <View ref={anchor('hand')} collapsable={false} style={styles.cardWell}><PlayingCard compact faceDown/></View>
          <Text style={styles.pileLabel}>Hand</Text>
        </View>
        <View style={styles.computerPile}>
          <View ref={anchor('groups')} collapsable={false} style={styles.cardWell}>
            {((activePlayer?.openingGroups.length ?? 0) + (activePlayer?.finalGroups.length ?? 0)) > 0 && <PlayingCard compact faceDown/>}
          </View>
          <Text style={styles.pileLabel}>Groups</Text>
        </View>
        <View style={styles.computerPile}>
          <View ref={anchor('discard')} collapsable={false} style={[styles.cardWell, discardLifted && styles.cardLifted]}>
            {round.discardPile.length > 0 && <PlayingCard compact card={round.discardPile.at(-1)}/>}
          </View>
          <Text style={styles.pileLabel}>Discard</Text>
        </View>
      </View>
      {!!botError && <><Text style={styles.handoffText}>{botError}</Text><Pressable style={styles.goldButton} onPress={() => { setBotError(''); setRetry(n => n + 1); }}><Text style={styles.goldButtonText}>Retry computer turn</Text></Pressable></>}
      <Pressable disabled={moving} style={[styles.goldButton, moving && styles.buttonDisabled]} onPress={() => setRound(undefined)}><Text style={styles.goldButtonText}>End practice · back to setup</Text></Pressable>
      {transferLayer}
    </View>
  </SafeAreaView>;

  if (!round.handVisible) {
    return (
      <SafeAreaView style={styles.handoff} edges={['bottom']}>
        <Stack.Screen options={{ title: 'Marriage table' }} />
        <View style={styles.handoffDeck}><PlayingCard faceDown /><PlayingCard faceDown /><PlayingCard faceDown /></View>
        <Text style={styles.handoffEyebrow}>{solo?'YOUR TURN':'PASS THE PHONE TO'}</Text>
        <Text style={styles.handoffName}>{activePlayer?.name}</Text>
        <Text style={styles.handoffText}>{solo?'Build three opening groups to see maal. Computers follow the same rules.':'Other players, look away before the hand is revealed.'}</Text>
        <Pressable accessibilityRole="button" style={styles.goldButton} onPress={() => setRound({ ...round, handVisible: true })}><Text style={styles.goldButtonText}>Reveal my hand</Text></Pressable>
      </SafeAreaView>
    );
  }

  const topDiscard = round.discardPile[round.discardPile.length - 1];
  return (
    <SafeAreaView style={styles.table} edges={['bottom']}>
      <Stack.Screen options={{ title: 'Marriage table' }} />
      <View ref={anchor('table')} collapsable={false} style={styles.motionRoot}>
      <ScrollView scrollEnabled={!moving} contentContainerStyle={styles.tableContent}>
        <TurnPanel player={solo ? 'Your turn' : `${activePlayer?.name}’s turn`}
          instruction={round.hasDrawn ? activePlayer?.hasSeenMaal && activeHand.length === 1
            ? 'Declare your completed hand and discard the last card.' : 'Select one card to discard.' : activePlayer?.hasSeenMaal
            ? 'Build final groups or draw one card.' : 'Build three pure groups to see maal, or draw one card.'}>
        <View style={[styles.drawArea, round.hasDrawn && styles.drawAreaIdle]}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Draw from stock, ${round.stock.length} cards`} disabled={moving || round.hasDrawn || round.stock.length === 0} onPress={drawFromStock} style={styles.pileButton}>
            <View ref={anchor('stock')} collapsable={false} style={styles.cardWell}><PlayingCard faceDown compact disabled={round.hasDrawn} /></View>
            <Text style={styles.pileLabel}>Stock · {round.stock.length}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Draw from discard, ${round.discardPile.length} cards`} disabled={moving || round.hasDrawn || !topDiscard} onPress={drawFromDiscard} style={styles.pileButton}>
            <View ref={anchor('discard')} collapsable={false} style={[styles.cardWell, discardLifted && styles.cardLifted]}><PlayingCard card={topDiscard} compact disabled={round.hasDrawn} /></View>
            <Text style={styles.pileLabel}>Discard · {round.discardPile.length}</Text>
          </Pressable>
        </View>
        </TurnPanel>

        <View ref={anchor('hand')} collapsable={false}><Text style={styles.handTitle}>Your hand <Text style={styles.handCount}>{activeHand.length}</Text> <Text style={styles.selectedCount}>· {selectedCards.length} selected</Text></Text></View>
        <View style={styles.handGrid}>
          {activeHand.map((card) => {
            const maalRole = activePlayer?.hasSeenMaal && round.maalCard ? getMaalRole(card, round.maalCard) : undefined;
            const isNew = card.id === round.drawnCardId;
            const lifted = playback?.transfer.movingIds?.includes(card.id);
            return <View key={card.id} ref={anchor(handCardAnchor(card.id))} collapsable={false} style={[styles.cardSlot, lifted && styles.cardLifted]}><PlayingCard card={card} compact disabled={moving} selected={selectedCardIds.includes(card.id)} highlighted={isNew} onPress={() => toggleCard(card.id)} />{isNew && <Text style={styles.newTag}>New</Text>}{maalRole && <Text style={styles.maalTag}>{maalRoleLabel(maalRole)}</Text>}</View>;
          })}
        </View>

        {round.hasDrawn && !(activePlayer?.hasSeenMaal && activeHand.length === 1) &&
          <Pressable accessibilityRole="button" disabled={moving || selectedCardIds.length !== 1} onPress={discardSelected}
            style={[styles.primaryButton, (moving || selectedCardIds.length !== 1) && styles.buttonDisabled]}>
            <Text style={styles.primaryButtonText}>Discard selected card</Text>
          </Pressable>}
        {!activePlayer?.hasSeenMaal ? (
          <View style={styles.openingPanel}>
            <View ref={anchor('groups')} collapsable={false} style={styles.openingHeader}>
              <View><Text style={styles.openingEyebrow}>BEFORE MAAL</Text><Text style={styles.openingTitle}>Opening groups {activePlayer?.openingGroups.length ?? 0}/3</Text></View>
              <Text style={styles.openingHelp}>Pure sequence or tunnella</Text>
            </View>
            {!!activePlayer?.openingGroups.length && <ScrollView ref={openingStrip} horizontal scrollEnabled={!moving} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.groupsStrip} onContentSizeChange={() => openingStrip.current?.scrollToEnd({ animated: true })}>
              {activePlayer.openingGroups.map((group, groupIndex) => (
                <View key={`group-${groupIndex}`} style={styles.openingGroup}>
                  <View style={styles.groupCards}>{group.cards.map((card) => <PlayingCard key={card.id} card={card} compact highlighted={card.id === round.drawnCardId} />)}</View>
                  <View style={styles.groupMeta}><Text style={styles.groupKind}>{group.kind === 'tunnella' ? `Tunnella${group.isInitialTunnella ? ' · bonus' : ''}` : 'Pure sequence'}</Text><Text style={styles.committedText}>Committed</Text></View>
                </View>
              ))}
            </ScrollView>}
            {(activePlayer?.openingGroups.length ?? 0) < 3 && (
              <Pressable accessibilityRole="button" disabled={moving || round.hasDrawn || selectedCards.length < 3} onPress={stageOpeningGroup} style={[styles.secondaryButton, (moving || round.hasDrawn || selectedCards.length < 3) && styles.buttonDisabled]}>
                <Text style={styles.secondaryButtonText}>Add selected opening group</Text>
              </Pressable>
            )}
            {activePlayer?.openingGroups.length === 3 && (
              <Pressable accessibilityRole="button" disabled={moving || round.hasDrawn} onPress={declareOpening} style={[styles.maalButton, (moving || round.hasDrawn) && styles.buttonDisabled]}><Text style={styles.maalButtonText}>Show 3 groups & see maal</Text></Pressable>
            )}
            {!!groupMessage && <Text style={styles.groupMessage}>{groupMessage}</Text>}
          </View>
        ) : round.maalCard ? (
          <>
            <View style={styles.finalPanel}>
              <View ref={anchor('groups')} collapsable={false} style={styles.openingHeader}><View><Text style={styles.openingEyebrow}>FINISH THE HAND</Text><Text style={styles.openingTitle}>Final groups · {activePlayer.finalGroups.length}</Text></View><Text style={styles.openingHelp}>{activePlayer.hand.length} loose cards</Text></View>
              {!!activePlayer.finalGroups.length && <ScrollView ref={finalStrip} horizontal scrollEnabled={!moving} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.groupsStrip} onContentSizeChange={() => finalStrip.current?.scrollToEnd({ animated: true })}>
                {activePlayer.finalGroups.map((group, groupIndex) => (
                  <View key={`final-${groupIndex}`} style={styles.openingGroup}>
                    <View style={styles.groupCards}>{group.cards.map((card) => <PlayingCard key={card.id} card={card} compact highlighted={card.id === round.drawnCardId} />)}</View>
                    <View style={styles.groupMeta}><Text style={styles.groupKind}>{finalGroupLabel(group.kind)}</Text><Text style={styles.committedText}>Committed</Text></View>
                  </View>
                ))}
              </ScrollView>}
              <Pressable accessibilityRole="button" disabled={moving || round.hasDrawn || selectedCards.length < 3} onPress={stageFinalGroup} style={[styles.secondaryButton, (moving || round.hasDrawn || selectedCards.length < 3) && styles.buttonDisabled]}><Text style={styles.secondaryButtonText}>Add selected final group</Text></Pressable>
              {!!groupMessage && <Text style={styles.groupMessage}>{groupMessage}</Text>}
              {activePlayer.hand.length === 1 && round.hasDrawn && (
                <Pressable disabled={moving} onPress={declareWin} style={[styles.maalButton, moving && styles.buttonDisabled]}><Text style={styles.maalButtonText}>Declare game & discard {activePlayer.hand[0].rank}</Text></Pressable>
              )}
            </View>
            <View style={styles.maalPanel}>
              <PlayingCard card={round.maalCard} />
              <View style={styles.maalCopy}><Text style={styles.openingEyebrow}>MAAL SEEN</Text><Text style={styles.maalTitle}>{round.maalCard.rank} of {round.maalCard.suit} is Tiplu</Text><Text style={styles.maalText}>Jhiplu, Poplu, Alter, and ordinary jokers can complete your final sequences and trials.</Text></View>
            </View>
            <Pressable disabled={moving} style={styles.openingToggle} onPress={() => setShowOpeningGroups((visible) => !visible)}><Text style={styles.openingToggleText}>{showOpeningGroups ? 'Hide opening groups' : 'Show opening groups'}</Text></Pressable>
            {showOpeningGroups && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.groupsStrip}>
              {activePlayer.openingGroups.map((group, groupIndex) => (
                <View key={`shown-opening-${groupIndex}`} style={styles.openingGroup}>
                  <View style={styles.groupCards}>{group.cards.map((card) => <PlayingCard key={card.id} card={card} compact />)}</View>
                  <Text style={styles.groupKind}>{group.kind === 'tunnella' ? `Tunnella${group.isInitialTunnella ? ' · scoring bonus' : ''}` : 'Pure sequence'}</Text>
                </View>
              ))}
            </ScrollView>}
          </>
        ) : null}

        <View style={styles.playerStrip}>
          {round.players.map((player, index) => (
            <View key={player.id} style={[styles.playerPill, index === round.currentPlayer && styles.activePlayerPill]}>
              <Text numberOfLines={1} style={[styles.playerPillName, index === round.currentPlayer && styles.activePlayerText]}>{player.name}</Text>
              <Text style={[styles.playerPillCount, index === round.currentPlayer && styles.activePlayerText]}>{player.hand.length + [...player.openingGroups, ...player.finalGroups].reduce((total, group) => total + group.cards.length, 0)} cards · {formatMoney((wallets[player.id] ?? Number(startingBalanceInput)) || 0)}</Text>
            </View>
          ))}
        </View>

        <Pressable disabled={moving} onPress={() => setRound(undefined)} style={styles.resetButton}><Text style={styles.resetButtonText}>End prototype round</Text></Pressable>
      </ScrollView>
      {transferLayer}
      </View>
    </SafeAreaView>
  );
}

function secureRandomIndex(length: number): number {
  if (length <= 0) throw new Error('Cannot choose maal from an empty stock.');
  const value = Crypto.getRandomValues(new Uint32Array(1))[0];
  return value % length;
}

function formatMoney(value: number, includePlus = false): string {
  const sign = value < 0 ? '−' : includePlus ? '+' : '';
  return `${sign}$${Math.abs(value).toFixed(2)}`;
}

const resultSuits = { clubs: '♣', diamonds: '♦', hearts: '♥', spades: '♠' };

const styles = StyleSheet.create({
  winningGroups: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  winningGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, padding: 5, borderRadius: 6, backgroundColor: '#FFF8EA' },
  winningCard: { color: '#17261F', fontWeight: '800' },
  safeArea: { flex: 1, backgroundColor: '#F4ECDD' },
  setup: { padding: 22, paddingBottom: 48 },
  eyebrow: { color: '#A93831', fontSize: 11, fontWeight: '900', letterSpacing: 1.5 },
  title: { color: '#17261F', fontSize: 38, fontWeight: '900', marginTop: 5 },
  lead: { color: '#425047', fontSize: 16, lineHeight: 23, marginTop: 7 },
  counterCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#17261F', borderRadius: 20, padding: 16, marginTop: 24 },
  counterButton: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#2C4438', alignItems: 'center', justifyContent: 'center' },
  counterButtonText: { color: '#FFF8EA', fontSize: 30, lineHeight: 32 },
  counterNumber: { color: '#FFF8EA', fontSize: 32, fontWeight: '900', textAlign: 'center' },
  counterLabel: { color: '#D5A94E', fontSize: 9, fontWeight: '900', letterSpacing: 1.2 },
  nameList: { gap: 9, marginTop: 18 },
  nameInput: { minHeight: 48, backgroundColor: '#FFFBF3', borderWidth: 1, borderColor: '#DCCFB9', borderRadius: 13, color: '#17261F', fontSize: 16, fontWeight: '700', paddingHorizontal: 15 },
  moneySetup: { flexDirection: 'row', gap: 10, marginTop: 18 },
  moneyField: { flex: 1 },
  moneyLabel: { color: '#786C5E', fontSize: 9, fontWeight: '900', letterSpacing: 0.8, marginBottom: 6 },
  moneyInputRow: { flexDirection: 'row', alignItems: 'center', minHeight: 48, backgroundColor: '#FFFBF3', borderWidth: 1, borderColor: '#DCCFB9', borderRadius: 13, paddingHorizontal: 13 },
  moneyPrefix: { color: '#246B57', fontSize: 17, fontWeight: '900' },
  moneyInput: { flex: 1, color: '#17261F', fontSize: 17, fontWeight: '900', paddingLeft: 4 },
  playMoneyNote: { color: '#786C5E', fontSize: 10, lineHeight: 15, marginTop: 7 },
  deckPreview: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E7DDC9', borderRadius: 16, padding: 14, marginTop: 18 },
  deckCopy: { flex: 1, marginLeft: 14 },
  deckTitle: { color: '#17261F', fontSize: 15, fontWeight: '800' },
  deckText: { color: '#5F6B63', fontSize: 12, lineHeight: 17, marginTop: 3 },
  primaryButton: { minHeight: 54, backgroundColor: '#A93831', borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, marginTop: 20 },
  primaryButtonText: { color: '#FFF', fontSize: 16, fontWeight: '900' },
  prototypeNote: { color: '#786C5E', fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 12 },
  handoff: { flex: 1, backgroundColor: '#17261F', alignItems: 'center', justifyContent: 'center', padding: 28 },
  handoffDeck: { flexDirection: 'row', gap: 0, marginBottom: 36 },
  handoffEyebrow: { color: '#D5A94E', fontSize: 11, fontWeight: '900', letterSpacing: 1.6 },
  handoffName: { color: '#FFF8EA', fontSize: 36, fontWeight: '900', textAlign: 'center', marginTop: 8 },
  handoffText: { color: '#C8D3CC', fontSize: 15, lineHeight: 22, textAlign: 'center', maxWidth: 310, marginTop: 9 },
  goldButton: { minHeight: 54, alignSelf: 'stretch', backgroundColor: '#D5A94E', borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginTop: 30 },
  goldButtonText: { color: '#17261F', fontSize: 16, fontWeight: '900' },
  table: { flex: 1, backgroundColor: '#E9E0CD' },
  motionRoot: { flex: 1 },
  computerTable: { width: '100%', maxWidth: 430, flex: 1, justifyContent: 'center', alignItems: 'center' },
  computerPiles: { alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-around', gap: 4, backgroundColor: '#246B57', borderRadius: 16, paddingVertical: 16, marginTop: 20 },
  computerPile: { alignItems: 'center', minWidth: 50 },
  cardWell: { width: 50, height: 70 },
  cardLifted: { opacity: 0 },
  tableContent: { padding: 16, paddingBottom: 44 },
  playerStrip: { flexDirection: 'row', gap: 7, marginTop: 14 },
  playerPill: { flex: 1, minWidth: 0, backgroundColor: '#F7F0E2', borderRadius: 11, paddingVertical: 8, paddingHorizontal: 5, alignItems: 'center' },
  activePlayerPill: { backgroundColor: '#A93831' },
  playerPillName: { color: '#425047', fontSize: 10, fontWeight: '800', maxWidth: '100%' },
  playerPillCount: { color: '#786C5E', fontSize: 8, marginTop: 2 },
  activePlayerText: { color: '#FFF' },
  drawArea: { flexDirection: 'row', justifyContent: 'center', gap: 20, backgroundColor: '#246B57', borderRadius: 12, paddingVertical: 8 },
  pileButton: { alignItems: 'center', minWidth: 80 },
  pileLabel: { color: '#FFF8EA', fontSize: 11, fontWeight: '800', marginTop: 7 },
  drawAreaIdle: { backgroundColor: '#3F6559' },
  openingPanel: { backgroundColor: '#FFF8EA', borderRadius: 18, borderWidth: 1, borderColor: '#DCCFB9', padding: 15, marginTop: 14 },
  openingHeader: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
  openingEyebrow: { color: '#A93831', fontSize: 9, fontWeight: '900', letterSpacing: 1.2 },
  openingTitle: { color: '#17261F', fontSize: 19, fontWeight: '900', marginTop: 2 },
  openingHelp: { color: '#786C5E', fontSize: 10, fontWeight: '700', textAlign: 'right' },
  groupsStrip: { flexDirection: 'row', gap: GROUP_GAP, paddingTop: GROUP_INSET, paddingRight: 5 },
  openingGroup: { width: GROUP_WIDTH, backgroundColor: '#E9E0CD', borderRadius: 13, padding: GROUP_INSET },
  groupCards: { flexDirection: 'row', flexWrap: 'wrap', gap: GROUP_CARD_GAP },
  groupMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  groupKind: { color: '#246B57', fontSize: 12, fontWeight: '900' },
  committedText: { color: '#786C5E', fontSize: 9, fontWeight: '800', textTransform: 'uppercase' },
  secondaryButton: { minHeight: 46, backgroundColor: '#246B57', borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  secondaryButtonText: { color: '#FFF', fontSize: 14, fontWeight: '900' },
  maalButton: { minHeight: 50, backgroundColor: '#D5A94E', borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  maalButtonText: { color: '#17261F', fontSize: 14, fontWeight: '900' },
  groupMessage: { color: '#603B16', fontSize: 12, lineHeight: 17, textAlign: 'center', marginTop: 9 },
  maalPanel: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F4DCA6', borderRadius: 18, borderWidth: 1, borderColor: '#D5A94E', padding: 14, marginTop: 14 },
  finalPanel: { backgroundColor: '#FFF8EA', borderRadius: 18, borderWidth: 1, borderColor: '#DCCFB9', padding: 15, marginTop: 10 },
  openingToggle: { minHeight: 44, backgroundColor: '#E7DDC9', borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 9 },
  openingToggleText: { color: '#603B16', fontSize: 12, fontWeight: '900' },
  maalCopy: { flex: 1, marginLeft: 15 },
  maalTitle: { color: '#17261F', fontSize: 17, fontWeight: '900', marginTop: 3, textTransform: 'capitalize' },
  maalText: { color: '#603B16', fontSize: 12, lineHeight: 17, marginTop: 4 },
  handTitle: { color: '#17261F', fontSize: 21, fontWeight: '900', marginTop: 20, marginBottom: 15 },
  handCount: { color: '#A93831' },
  selectedCount: { color: '#786C5E', fontSize: 12 },
  handGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  cardSlot: { alignItems: 'center', marginBottom: 5 },
  maalTag: { color: '#FFF', backgroundColor: '#A93831', borderRadius: 5, overflow: 'hidden', fontSize: 7, fontWeight: '900', paddingHorizontal: 4, paddingVertical: 2, marginTop: 2 },
  newTag: { color: '#FFF', backgroundColor: '#2B7BBB', borderRadius: 5, overflow: 'hidden', fontSize: 7, fontWeight: '900', paddingHorizontal: 5, paddingVertical: 2, marginTop: 2 },
  buttonDisabled: { opacity: 0.42 },
  resetButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  resetButtonText: { color: '#7A211D', fontSize: 13, fontWeight: '700' },
  resultPage: { flex: 1, backgroundColor: '#17261F' },
  resultContent: { alignItems: 'center', padding: 22, paddingBottom: 45 },
  scoreTable: { alignSelf: 'stretch', backgroundColor: '#FFF8EA', borderRadius: 16, overflow: 'hidden' },
  scoreHeader: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#D5A94E', paddingVertical: 10, paddingHorizontal: 10 },
  scoreEntry: { borderTopWidth: 1, borderTopColor: '#E3D7C2' },
  scoreRow: { flexDirection: 'row', alignItems: 'center', minHeight: 58, paddingVertical: 9, paddingHorizontal: 10 },
  scoreCell: { flex: 1, color: '#17261F', fontSize: 11, fontWeight: '800', textAlign: 'right' },
  scoreName: { flex: 1.5, textAlign: 'left' },
  scorePlayer: { color: '#17261F', fontSize: 12, fontWeight: '900' },
  scoreSeen: { color: '#786C5E', fontSize: 9, marginTop: 2 },
  breakdownText: { color: '#603B16', backgroundColor: '#F4ECDD', fontSize: 10, lineHeight: 15, paddingVertical: 8, paddingHorizontal: 10 },
  positive: { color: '#246B57' },
  negative: { color: '#A93831' },
  settlementNote: { color: '#C8D3CC', fontSize: 11, lineHeight: 17, textAlign: 'center', marginTop: 15, maxWidth: 460 },
  newTableButton: { minHeight: 48, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  newTableText: { color: '#FFF8EA', fontSize: 13, fontWeight: '800' },
});
