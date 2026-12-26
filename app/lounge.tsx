import { DerbyScreen } from '@/src/lounge/DerbyScreen';
import { isHighland, stops, type Highland } from '@/src/lounge/highlands';
import { vehicles } from '@/src/lounge/rentals';
import { useRental } from '@/src/lounge/useRental';
import { RentalPanel } from '@/src/lounge/RentalPanel';
import { FishingPier } from '@/src/lounge/FishingPier';
import { ChallengeHud, RecordBoard, useLaneRecords } from '@/src/lounge/ChallengeHud';
import { challenges, isChallenge, makeRound, type Round } from '@/src/lounge/challenges';
import { Shop } from '@/src/arcade/ShopModal';
import { useWallet } from '@/src/arcade/WalletProvider';
import { gestures, placeNames, stores, type Action, type Gesture, type Place } from '@/src/lounge/life';
import { useEffect, useRef, useState } from 'react';
import { Image, Keyboard, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WorldHeader, Shortcut, dusk } from '@/src/lounge/Dusk';
import { art } from '@/src/arcade/art';
import { useJoystick } from '@/src/hooks/useJoystick';
import { useLocalSearchParams,useIsFocused, useRouter } from 'expo-router';
import { games, type Game } from '@/src/data/games';
import { tableCast } from '@/src/character/tableCast';
import { shuffled } from '@/src/character/roster';
import { acceptInvite, partySizes, type Party } from '@/src/lounge/party';
import { babaName } from '@/src/lounge/terrain';
import { ValleyStage, type Visit } from '@/src/lounge/ValleyStage';
import { districtNames, houses } from '@/src/lounge/village';

const provisions = {
  'Potato fields':'potatoes','Chicken farm':'eggs','Goat farm':'goat cheese','Yak pasture':'yak butter',
} as const;
const trailNotes:Record<Highland,string>={
  'Potato fields':'Help with the harvest. Gather four ingredients across the valley for a picnic at Pine lake.',
  'Chicken farm':'Pick up fresh eggs at the east farm. Follow the trail uphill to Ochre pass.',
  'Goat farm':'Collect cheese from the goat herders. The pack donkeys are up the western trail.',
  'Yak pasture':'Pick up butter from the herders, then follow the pine trail to the lakeshore.',
  'Cow pasture':'The dairy herd grazes up the slope. Visit Nepville to raise your own dairy cow.',
  'Donkey stop':'The caravan is resting here. Follow the western trail to the yak pasture or ride east to the temple.',
  'Hill temple':'Pause beneath the prayer flags. The horse track is just east of the temple.',
  'Ochre pass':'Ride between the sandstone towers. The track runs parallel to the west.',
  'Pine lake':'Bring potatoes, eggs, goat cheese and yak butter for a lakeside picnic.',
  'Horse race':'Travel to the Highland Derby circuit for two laps against three riders. Take the inside jumps or the longer outside line. Two clean jumps earn a burst.',
};
const districts = ['Outdoor', 'Card', 'Board'] as const;
const nameOf = (game: Game) => game.name.split(' / ')[0];
const findGame = (slug: string) => games.find(g => g.slug === slug)!;
type Message = { who: string; text: string };
function Button({ label, onPress, gold = false }: {label:string; onPress:()=>void; gold?:boolean}) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({pressed})=>[s.button,gold && s.gold,pressed && {opacity:.8}]}>
    <Text style={[s.buttonText,gold && s.ink]}>{label}</Text>
  </Pressable>;
}
export default function Lounge() {
  const router=useRouter();
  const focused=useIsFocused();
  const {width,height}=useWindowDimensions();
  const insets=useSafeAreaInsets();
  const overlay=[s.scrim,{paddingTop:insets.top,paddingBottom:insets.bottom,paddingLeft:insets.left,paddingRight:insets.right}];
  const [left]=useJoystick();
  const compact=width<720 || height<500;
  const [chat,setChat]=useState(false);
  const available=width-insets.left-insets.right;
  const cover=available<630;
  const chatWidth=cover?width:Math.min(370,Math.max(302,available*.29))+insets.right;
  const worldWidth=available-(chat&&!cover?chatWidth-insets.right:0);
  const dock=left?{right:insets.right+12}:{left:insets.left+12};
  const bottom=insets.bottom+14;
  const [keyboardTop,setKeyboardTop]=useState<number>();
  useEffect(()=>{
    if(Platform.OS==='web')return;
    const show=Keyboard.addListener(Platform.OS==='ios'?'keyboardWillShow':'keyboardDidShow',
      event=>setKeyboardTop(event.endCoordinates.screenY));
    const hide=Keyboard.addListener(Platform.OS==='ios'?'keyboardWillHide':'keyboardDidHide',
      ()=>setKeyboardTop(undefined));
    return ()=>{show.remove();hide.remove();};
  },[]);
  // Android may have already resized the window for the keyboard.
  const chatBottom=keyboardTop===undefined?insets.bottom+10:Math.max(4,height-keyboardTop+4);
  const chatHeight=height-chatBottom-insets.top-10;
  const composing=chatHeight<235;
  const [unread,setUnread]=useState(2);
  const [speech,setSpeech]=useState<Message>();
  useEffect(()=>{
    if(!speech)return;
    const timer=setTimeout(()=>setSpeech(undefined),3600);
    return ()=>clearTimeout(timer);
  },[speech]);
  const [locals]=useState(()=>shuffled(tableCast.filter(p=>p.id!==babaName)).map(p=>p.id));
  const [directory,setDirectory]=useState(false);
  const {arrival:arrivalMode}=useLocalSearchParams<{arrival?:string}>();
  const [visit,setVisit]=useState<Visit|undefined>(arrivalMode==='bus'?{place:'Bus stop'}:undefined);
  const [near,setNear]=useState<Place>();
  const [doors,setDoors]=useState(false);
  const [boarded,setBoarded]=useState(false);
  const [panel,setPanel]=useState<Place|'Emotes'>();
  const [action,setAction]=useState<Action>();
  const [photo,setPhoto]=useState('');
  const [notice,setNotice]=useState('');
  const [shop,setShop]=useState<Game | 'all'>();
  const account=useWallet();
  const [basket,pack]=useState<string[]>([]);
  const [horse,saddle]=useState(false);
  const [race,setRace]=useState(0);
  function startRace(){
    mount(false);saddle(false);setPanel(undefined);setChat(false);setNotice('');setRace(n=>n+1);
  }
  const [mounted,mount]=useState(false);
  const {rental,remaining}=useRental();
  const bike=mounted?rental?.model:undefined;
  useEffect(()=>{
    if(!rental && mounted){mount(false);setNotice('Your six-hour rental has ended.');}
  },[rental,mounted]);
  function toggleRide(on:boolean){
    saddle(false);mount(on);setPanel(undefined);
    if(rental)setNotice((on?vehicles[rental.model].name:'Walking')+' · '+remaining+' left');
    else setNotice('Ride with the movement controls · Tap the cycle to dismount');
  }
  const board=useLaneRecords();
  const [records,setRecords]=useState(false);
  const [turn,setTurn]=useState<{round:Round;id:number}>();
  const interacting=!!race || !!turn || records || !!panel || !!photo || !!shop;
  useEffect(()=>{
    if(!notice)return;
    const timeout=setTimeout(()=>setNotice(''),4300);
    return ()=>clearTimeout(timeout);
  },[notice]);
  function pose(name:Gesture){
    saddle(false);
    mount(false);
    setAction(old=>({name,id:(old?.id??0)+1}));
    setPanel(undefined);
  }
  function openPlace(name:Place){
    setDirectory(false);
    if(compact)setChat(false);
    if(name==='Bus stop')setBoarded(false);
    if(near!==name){setVisit({place:name});return;}
    if(isChallenge(name)||name==='Fishing pier'){mount(false);saddle(false);}
    if(isChallenge(name)){
      if(!board.loaded){setNotice('Loading records…');return;}
      setChat(false);setNotice('');setTurn({id:1,round:makeRound(name)});
    }else if(name==='Falls bridge')setNotice('Cross the bridge to reach the stadiums.');
    else if(name==='Clothing'||name==='Jewellery'){
      router.push({pathname:'/character',params:{section:name.toLowerCase()}});
    }else if(name==='Linge ping')pose('Swing');
    else if(name==='Bus bridge')setNotice('Follow the footpath beside the bus lane to the stadiums.');
    else if(name==='Suspension bridge')setNotice('Cross to Board Garden. The highland trail starts behind the houses.');
    else setPanel(name);
  }
  async function treat(name:string){
    if(!account.ready || account.busy)return;
    const change=await account.visit('tea');
    if(change===null){setNotice(account.wallet.coins<5?'You need 5 coins for tea.':'Could not save the purchase.');setPanel(undefined);return;}
    pose('Tea');
    say(name,'Dhanyabad! Come sit with us.');
    setNotice('Tea for '+name+' · 5 coins');
  }
  async function bless(){
    if(!account.ready || account.busy)return;
    const change=await account.visit('blessing');
    pose('Sit');
    setNotice(change===null?'Could not save the blessing.':change==='already'?'Come back tomorrow for another blessing.':
      'Bishnu Baba · May your path be bright.'+(change?' +25 coins':''));
  }
  const [party,setParty]=useState<Party | null>(()=>({id:1,slug:'volleyball',capacity:4,members:[locals[0],locals[1]]}));
  const [inspect,setInspect]=useState<Game | null>(null);
  const [capacity,setCapacity]=useState(2);
  const [invitation,showInvitation]=useState(false);
  const [draft,setDraft]=useState('');
  const [messages,setMessages]=useState<Message[]>([{who:locals[0],text:'Anyone up for volleyball?'},{who:locals[2],text:'Namaste from the courtyard!'}]);
  const history=useRef<React.ComponentRef<typeof ScrollView>>(null);
  const sequence=useRef(1);
  const launched=useRef(0);
  const joined=!!party?.members.includes('You');
  const full=!!party && party.members.length===party.capacity;
  const host=party?.members[0];
  function say(who:string,text:string) {
    const message={who,text};
    setMessages(old=>[...old.slice(-59),message]);
    setSpeech(message);
    if(!chat && who!=='You')setUnread(n=>Math.min(60,n+1));
  }
  useEffect(()=>{
    if (!focused || !party || !joined || full) return;
    const guest=locals.find(id=>!party.members.includes(id));
    if (!guest) return;
    const timer=setTimeout(()=>setParty(current=>current?.id===party.id ? acceptInvite(current,guest) : current),1300);
    return ()=>clearTimeout(timer);
  },[party,joined,full,locals,focused]);
  useEffect(()=>{
    if(!focused || !party || !joined || !full) return;
    const timer=setTimeout(()=>{
      if (launched.current===party.id) return;
      launched.current=party.id;
      router.replace({pathname:`/play/${party.slug}`,params:{mode:'solo',seats:String(party.capacity),guests:party.members.filter(id=>id!=='You').join(',')}});
    },900);
    return ()=>clearTimeout(timer);
  },[party,joined,full,router,focused]);

  function select(game:Game) {
    if(joined) { showInvitation(true); return; }
    setInspect(game); showInvitation(false);
    const sizes=partySizes(game);
    setCapacity(sizes.includes(4)?4:sizes[0]);
  }
  function hostGame() {
    if (!inspect || joined) return;
    setParty({id:++sequence.current,slug:inspect.slug,capacity,members:['You']});
    say('You','Opened a '+nameOf(inspect)+' invitation.');
    setInspect(null); showInvitation(false);
  }
  function join() {
    setParty(old=>old && acceptInvite(old,'You')); setInspect(null); showInvitation(false);
  }
  function leave() {
    if(!party) return;
    if(host==='You') setParty(null);
    else setParty({...party,members:party.members.filter(id=>id!=='You')});
    showInvitation(false);
  }
  function send() {
    const text=draft.trim();
    if(text){ say('You',text); setDraft(''); }
  }
  const members=party?.members.filter(id=>id!=='You') || [];
  const visible=[...new Set([...members,...locals.slice(0,5)])];
  const partyLabel=party ? nameOf(findGame(party.slug))+' · '+party.members.length+'/'+party.capacity : '';
  return <View style={s.screen}>
    <View style={[s.grow,{marginRight:chat&&!cover?chatWidth:0}]}>
        <ValleyStage holdBus={panel==='Bus stop'} onBusDoors={setDoors} horse={horse} bike={bike} round={turn?.round} speech={speech} left={left} teaGuests={locals.slice(-2)} action={action} onNear={setNear} onPlace={openPlace} onPhoto={uri=>uri?setPhoto(uri):setNotice('Photo unavailable')} active={focused && !race} onEnter={game=>router.push(`/game/${game.slug}`)} guests={visible} members={party?.members || []} host={host} partyLabel={partyLabel} visit={visit}
          paused={!focused || interacting || directory || !!inspect || invitation || (cover && chat)} onDoor={select} onPerson={name=>{
            if(name===host || (name==='You' && joined)){setInspect(null);showInvitation(true);}
            else if(name!=='You')say(name,'Namaste! See you in the village.');
          }}/>
    {!turn && !race && <>
    {(!cover || !chat) && <View pointerEvents="box-none" style={[s.top,{top:insets.top+10,left:insets.left+10,right:insets.right+10}]}>
      <WorldHeader width={worldWidth} openShop={()=>setShop('all')}/>
    </View>}
    {(!chat || !cover) && <View style={[s.row,dock,{position:'absolute',bottom}]}>
      <Shortcut icon="map" label="Places" onPress={()=>setDirectory(true)}/>
      {horse?<Button label="Dismount" onPress={()=>saddle(false)}/>:<Shortcut icon="cycle" label={rental?(bike?'Dismount':'Ride '+vehicles[rental.model].name):'Cycle rental'}
        onPress={()=>rental?toggleRide(!mounted):setPanel('Cycle rental')}/> }
      <Shortcut icon="emote" label="Emotes" onPress={()=>setPanel('Emotes')}/>
      {worldWidth>350 && <Shortcut icon="camera" label="Group selfie" onPress={()=>pose('Group selfie')}/>}
    </View>}
    {near && (!cover || !chat) && <View style={{position:'absolute',bottom:worldWidth<640?bottom+65:bottom,alignSelf:'center'}}>
      <Button gold label={near==='Linge ping'?'Swing':isChallenge(near)?'Play '+near:near} onPress={()=>openPlace(near)}/>
    </View>}
    </>}
    </View>
    {race?<DerbyScreen key={race} replay={startRace} leave={()=>setRace(0)}/>:turn?<ChallengeHud key={turn.id} round={turn.round} board={board} leave={()=>setTurn(undefined)}
      replay={firstScore=>setTurn({round:{...makeRound(turn.round.game),duel:turn.round.duel,firstScore},id:turn.id+1})}/>:<>
    {!chat && <View style={{position:'absolute',right:insets.right+12,top:height/2-23}}>
      <Shortcut icon="chat" label="Chautari chat" count={unread} onPress={()=>{setChat(true);setUnread(0);}}/>
    </View>}
    {chat && <View style={[s.chat,{width:chatWidth,paddingTop:insets.top+10,paddingBottom:chatBottom,
      paddingRight:insets.right+10,paddingLeft:cover?insets.left+10:10}]}>
      {!composing && <View style={s.row}>
        <View style={s.grow}><Text style={s.heading}>Chautari</Text><Text style={s.meta}>Local chat · Simulated guests</Text></View>
        {!joined && <Button label="+ Game" onPress={()=>{setChat(false);select((visit && visit!=='station' && 'house' in visit && visit.house.game) || findGame('marriage'));}}/>}
        <Shortcut icon="close" label="Hide chat" onPress={()=>setChat(false)}/>
      </View>}
      <ScrollView ref={history} style={s.grow} keyboardShouldPersistTaps="handled" onContentSizeChange={()=>history.current?.scrollToEnd()}>
        {messages.map((m,i)=>{
          const guest=tableCast.find(c=>c.id===m.who);
          return <View key={i} style={s.message}>
            {guest?<Pressable accessibilityRole="button" accessibilityLabel={'View '+guest.id+' profile'} style={{minWidth:44,minHeight:44,justifyContent:'center'}} onPress={()=>router.push({pathname:'/profile',params:{guest:guest.id}})}><Image source={guest.image} style={s.avatar}/></Pressable>:<Text style={s.you}>Y</Text>}
            <Text selectable style={[s.copy,s.grow]}><Text style={s.author}>{m.who}  </Text>{m.text}</Text>
          </View>;
        })}
      </ScrollView>
      {party && !composing && <View style={s.invite}>
        <Image source={art[party.slug].image} resizeMode="contain" style={{width:39,height:39}}/>
        <View style={s.grow}><Text style={s.meta}>{host} · Game invite</Text><Text style={s.sub}>{partyLabel}</Text></View>
        <Button gold label={joined?(full?'Ready':'Party'):'Join'} onPress={()=>{setChat(false);if(joined)showInvitation(true);else join();}}/>
      </View>}
      <View style={s.compose}>
        {composing && <Shortcut icon="close" label="Hide chat" onPress={()=>setChat(false)}/>}
        <TextInput accessibilityLabel="Chat message" placeholder="Message Chautari" placeholderTextColor="#C6BFE5" value={draft} maxLength={240} onChangeText={setDraft} onSubmitEditing={send} returnKeyType="send" style={s.input}/><Shortcut icon="send" label="Send" onPress={send}/></View>
    </View>}
    {!!notice && <Text pointerEvents="none" style={s.notice}>{notice}</Text>}
    {shop && <Shop initial="games" game={shop==='all'?undefined:shop} close={()=>setShop(undefined)}/>}
    {!!photo && <View style={overlay}><Image source={{uri:photo}} style={{flex:1}} resizeMode="contain"/>
      <Button label="Close photo" onPress={()=>setPhoto('')}/></View>}
    {panel==='Fishing pier' && <FishingPier close={()=>setPanel(undefined)}/>}
    {panel && panel!=='Fishing pier' && <View style={overlay}><ScrollView contentContainerStyle={s.modalWrap}><View style={[s.panel,panel==='Cycle rental'&&!rental&&{maxWidth:870}]}>
      <Text style={s.heading}>{panel}</Text>
      {panel==='Cycle rental' && <RentalPanel rental={rental} remaining={remaining} riding={!!bike} mount={toggleRide}/>}
      {isHighland(panel) && <>
        <Text style={s.copy}>{trailNotes[panel]}</Text>
        {panel==='Horse race' && <>
          <Button gold label="Start race" onPress={startRace}/>
          <Button label="Ride a horse freely" onPress={()=>{
            setPanel(undefined);mount(false);saddle(true);setNotice('Use the movement controls to ride · Sprint to gallop');
          }}/>
        </>}
        {panel in provisions && <Button gold label={basket.includes(panel)?'Packed · '+provisions[panel as keyof typeof provisions]:'Collect '+provisions[panel as keyof typeof provisions]}
          onPress={()=>{
            const items=[...new Set([...basket,panel])];
            pack(items);pose('Clap');setNotice(items.length===4?'Picnic ready · Head to Pine lake':items.length+'/4 picnic ingredients');
          }}/>}
        {panel==='Hill temple' && <Button gold label="Namaste" onPress={()=>pose('Namaste')}/>}
        {panel==='Donkey stop' && <Button label="Wave to the caravan" onPress={()=>pose('Wave')}/>}
        {panel==='Ochre pass' && <Button label="Take a trail photo" onPress={()=>pose('Group selfie')}/>}
        {panel==='Pine lake' && <Button gold label={basket.length===4?'Enjoy picnic':'Sit by the lake'}
          onPress={()=>{pose(basket.length===4?'Picnic':'Sit');if(basket.length===4){pack([]);setNotice('Picnic complete · Thank you, farmers!');}}}/>}
      </>}
      {panel==='Emotes' && <View style={s.houseList}>{gestures.map(name=><Button key={name} label={name} onPress={()=>pose(name)}/>)}</View>}
      {panel==='Chiya Pasal' && <>
        <Button label="Sit together" onPress={()=>pose('Tea')}/>
        <Text style={s.copy}>Buy a guest tea · {account.wallet.coins} coins left</Text>
        {locals.slice(-2).map(name=><Button key={name} label={'Tea for '+name+' · 5 coins'} onPress={()=>treat(name)}/>)}
      </>}
      {panel==='Bishnu Baba' && <>
        <Button label="Sit beside Baba" onPress={()=>pose('Sit')}/>
        <Button gold label="Receive daily blessing" onPress={bless}/>
      </>}
      {panel==='Sports shop' && games.filter(game=>game.kind==='Outdoor').map(game=>
        <Button key={game.slug} label={game.name} onPress={()=>{setPanel(undefined);setShop(game);}}/>)}
      {panel==='Bus stop' && (boarded?<><Text style={s.copy}>Choose your destination</Text>
        <Button label="Chautari" onPress={()=>{setPanel(undefined);setVisit({place:'Bus stop'});}}/>
        <Button gold label="Kathmandu · Swayambhunath" onPress={()=>{setPanel(undefined);router.push('/kathmandu');}}/>
        <Button gold label="Kathmandu · Soltini Casino" onPress={()=>{setPanel(undefined);router.push({pathname:'/kathmandu',params:{arrival:'soltini'}});}}/>
        <Button gold label="Nepville" onPress={()=>{setPanel(undefined);router.push('/nepville');}}/></>:
        doors?<Button gold label="Board bus" onPress={()=>{mount(false);saddle(false);setBoarded(true);}}/>:
        <Text style={s.copy}>Waiting for the bus…</Text>)}
      <Button label={panel==='Bus stop'?'Leave station':'Back to Chautari'} onPress={()=>setPanel(undefined)}/>
    </View></ScrollView></View>}
    {records && <View style={overlay}><RecordBoard board={board} close={()=>setRecords(false)}
      visit={place=>{setRecords(false);setVisit({place});}}/></View>}
    {directory && <View style={overlay}><ScrollView contentContainerStyle={s.modalWrap}><View style={s.panel}>
      <Text style={s.heading}>Explore Chautari</Text>
      <View style={s.houseList}>
        <Button gold label="Bus station · Kathmandu & Nepville" onPress={()=>{setDirectory(false);setChat(false);setVisit({place:'Bus stop'});}}/>
      </View>
      <Text style={s.copy}>For Soltini Casino, board the bus and choose Kathmandu · Soltini Casino.</Text>
      <Text style={s.author}>Chautari Market</Text>
      <View style={s.houseList}>{stores.map(name=><Button key={name} gold label={name}
        onPress={()=>{setDirectory(false);setVisit({place:name});}}/>)}</View>
      <Text style={s.author}>Highlands · Beyond Board Garden</Text>
      <Text style={s.copy}>Cross the farm bridges or take a shortcut. Picnic basket · {basket.length}/4</Text>
      <View style={s.houseList}>
        {stops.map(name=><Button key={name} gold={name==='Horse race'} label={name+(basket.includes(name)?' ✓':'')}
          onPress={()=>{setDirectory(false);setChat(false);setVisit({place:name});}}/>)}
      </View>
      <Text style={s.author}>Street games · West lane</Text>
      <View style={s.houseList}>
        {challenges.map(name=><Button key={name} label={name} onPress={()=>{setDirectory(false);setVisit({place:name});}}/>)}
        <Button gold label="Records" onPress={()=>{setDirectory(false);setRecords(true);}}/>
      </View>
      {districts.map(kind=><View key={kind}><Text style={s.author}>{districtNames[kind]}</Text>
        <View style={s.houseList}>{houses.filter(h=>h.game.kind===kind).map(h=><Button key={h.game.slug} label={nameOf(h.game)}
          onPress={()=>{setDirectory(false);setChat(!compact && chat);setVisit({house:h});}}/>)}</View></View>)}
      <Text style={s.author}>Around Chautari</Text>
      <View style={s.houseList}>
        {placeNames.filter(name=>name!=='Bus stop'&&!isHighland(name)&&!isChallenge(name)&&!stores.includes(name)).map(name=><Button key={name} label={name} onPress={()=>{setDirectory(false);setVisit({place:name});}}/>)}
        <Button label="Police station" onPress={()=>{setDirectory(false);setVisit('station');}}/>
      </View>
      <Button label="Back to Chautari" onPress={()=>setDirectory(false)}/>
    </View></ScrollView></View>}
    {(inspect || (invitation && party)) && <View style={overlay}><ScrollView contentContainerStyle={s.modalWrap}><View style={s.panel}>
      {inspect ? <><Text style={s.author}>Host a game</Text><Text style={s.heading}>{nameOf(inspect)}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator style={{maxHeight:55}}>{games.map(g=><Button key={g.slug} label={nameOf(g)} gold={inspect.slug===g.slug} onPress={()=>select(g)}/>)}</ScrollView>
        <Text style={s.copy}>Players needed</Text><ScrollView horizontal style={{maxHeight:55}}>{partySizes(inspect).map(n=><Button key={n} label={String(n)} gold={capacity===n} onPress={()=>setCapacity(n)}/>)}</ScrollView>
        <Button gold label="Invite Chautari" onPress={hostGame}/></> : party && <>
          <Text style={s.author}>{host}’s party</Text><Text style={s.heading}>{partyLabel}</Text><Text style={s.copy}>{party.members.join('  ·  ')}</Text>
          <Button gold label={joined?'Leave party':'Accept invite'} onPress={joined?leave:join}/></>}
      <Button label="Back to Chautari" onPress={()=>{setInspect(null);showInvitation(false);}}/>
    </View></ScrollView></View>}
  </>}
  </View>;
}

const s=StyleSheet.create({
  screen:{flex:1,backgroundColor:dusk.ink},grow:{flex:1},
  top:{position:'absolute'},
  row:{flexDirection:'row',alignItems:'center',gap:8},
  notice:{position:'absolute',top:76,alignSelf:'center',padding:10,backgroundColor:dusk.ink,borderRadius:12,color:dusk.gold,fontWeight:'bold'},
  heading:{fontFamily:'Lilita',fontSize:24,color:dusk.paper},sub:{fontFamily:'Lilita',fontSize:17,color:dusk.paper},
  meta:{fontSize:11,color:'#DDD7FF',fontWeight:'600'},
  houseList:{flexDirection:'row',flexWrap:'wrap'},
  button:{minHeight:44,minWidth:44,alignItems:'center',justifyContent:'center',backgroundColor:dusk.plum,paddingHorizontal:13,borderRadius:13,margin:2,borderWidth:1,borderColor:'#756BAF',borderBottomWidth:3},
  buttonText:{color:dusk.paper,fontWeight:'800'},gold:{backgroundColor:dusk.gold,borderColor:'#DF9124'},ink:{color:dusk.ink},
  chat:{position:'absolute',right:0,top:0,bottom:0,gap:8,backgroundColor:dusk.ink,borderLeftWidth:2,borderColor:'#756BAF'},
  message:{flexDirection:'row',alignItems:'center',gap:8,marginVertical:5},
  avatar:{width:31,height:31,borderRadius:16,borderColor:'#AA9EE0',borderWidth:1},
  you:{width:31,lineHeight:31,textAlign:'center',borderRadius:16,overflow:'hidden',backgroundColor:dusk.gold,color:dusk.ink,fontWeight:'900'},
  author:{fontWeight:'800',color:'#FF8996',fontSize:14},
  copy:{color:dusk.paper,fontSize:14,lineHeight:20},
  invite:{flexDirection:'row',alignItems:'center',borderRadius:15,padding:6,gap:6,backgroundColor:dusk.plum},
  compose:{flexDirection:'row',alignItems:'center',backgroundColor:'#100F2B',borderRadius:14},
  input:{flex:1,color:'white',padding:10,minHeight:44,fontSize:16},
  scrim:{...StyleSheet.absoluteFill,zIndex:500,backgroundColor:'#100C2DAA'},modalWrap:{flexGrow:1,justifyContent:'center',alignItems:'center',padding:12},
  panel:{width:'100%',maxWidth:440,borderRadius:22,padding:16,gap:8,backgroundColor:dusk.ink,borderWidth:1.5,borderColor:'#998DDC'},
});
