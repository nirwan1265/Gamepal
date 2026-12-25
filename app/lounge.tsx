import { Shop } from '@/src/arcade/ShopModal';
import { useWallet } from '@/src/arcade/WalletProvider';
import { gestures, placeNames, type Action, type Gesture, type Place } from '@/src/lounge/life';
import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useIsFocused, useRouter } from 'expo-router';
import { games, type Game } from '@/src/data/games';
import { tableCast } from '@/src/character/tableCast';
import { shuffled } from '@/src/character/roster';
import { acceptInvite, partySizes, type Party } from '@/src/lounge/party';
import { babaName } from '@/src/lounge/terrain';
import { ValleyStage, type Visit } from '@/src/lounge/ValleyStage';
import { districtNames, houses } from '@/src/lounge/village';

const districts = ['Outdoor', 'Card', 'Board'] as const;
const nameOf = (game: Game) => game.name.split(' / ')[0];
const findGame = (slug: string) => games.find(g => g.slug === slug)!;
type Message = { who: string; text: string };
function Button({ label, onPress, gold = false }: {label:string; onPress:()=>void; gold?:boolean}) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={[s.button,gold && s.gold]}>
    <Text style={[s.buttonText,gold && s.ink]}>{label}</Text>
  </Pressable>;
}
export default function Lounge() {
  const router=useRouter();
  const focused=useIsFocused();
  const compact=useWindowDimensions().width<720;
  const [chat,setChat]=useState(!compact);
  const [locals]=useState(()=>shuffled(tableCast.filter(p=>p.id!==babaName)).map(p=>p.id));
  const [directory,setDirectory]=useState(false);
  const [visit,setVisit]=useState<Visit>();
  const [near,setNear]=useState<Place>();
  const [panel,setPanel]=useState<Place|'Emotes'>();
  const [action,setAction]=useState<Action>();
  const [photo,setPhoto]=useState('');
  const [notice,setNotice]=useState('');
  const [shop,setShop]=useState<Game>();
  const account=useWallet();
  const interacting=!!panel || !!photo || !!shop;
  useEffect(()=>{
    if(!notice)return;
    const timeout=setTimeout(()=>setNotice(''),4300);
    return ()=>clearTimeout(timeout);
  },[notice]);
  function pose(name:Gesture){
    setAction(old=>({name,id:(old?.id??0)+1}));
    setPanel(undefined);
  }
  function openPlace(name:Place){
    setDirectory(false);
    if(compact)setChat(false);
    if(near!==name){setVisit({place:name});return;}
    if(name==='Clothing'||name==='Jewellery'){
      router.push({pathname:'/character',params:{section:name.toLowerCase()}});
    }else if(name==='Linge ping')pose('Swing');
    else if(name==='Suspension bridge')setNotice('Follow the planks to the market.');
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
  function say(who:string,text:string) { setMessages(old=>[...old.slice(-59),{who,text}]); }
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
  return <SafeAreaView style={s.screen}>
    <View style={s.header}>
      <View style={s.grow}><Text style={s.heading}>Chautari</Text><Text style={s.meta}>Local demo · simulated guests</Text></View>
      <Button label={chat?'Hide chat':'Chautari chat'} onPress={()=>setChat(!chat)}/>
      <Button label="Game list" onPress={()=>router.push('/catalog')}/>
    </View>
    <View style={s.body}>
      <View style={s.grow}>
        <ValleyStage teaGuests={locals.slice(-2)} action={action} onNear={setNear} onPlace={openPlace} onPhoto={uri=>uri?setPhoto(uri):setNotice('Photo unavailable')} active={focused} onEnter={game=>router.push(`/game/${game.slug}`)} guests={visible} members={party?.members || []} host={host} partyLabel={partyLabel} visit={visit}
          paused={!focused || interacting || directory || !!inspect || invitation || (compact && chat)} onDoor={select} onPerson={name=>{
            if(name===host || (name==='You' && joined)){setInspect(null);showInvitation(true);}
            else if(name!=='You')say(name,'Namaste! See you in the village.');
          }}/>
        <View style={s.nav}><Button label="Emotes" onPress={()=>setPanel('Emotes')}/>
          {near && <Button gold label={near==='Linge ping'?'Swing':near} onPress={()=>openPlace(near)}/>}
          <Button label={compact?'Places':'Find a game house'} onPress={()=>setDirectory(true)}/></View>
      </View>
      {chat && <View style={[s.chat,compact && s.drawer]}>
        <Text style={s.sub}>Chautari chat</Text>
        <ScrollView ref={history} style={s.grow} onContentSizeChange={()=>history.current?.scrollToEnd({animated:true})}>
          {messages.map((m,i)=><View key={i} style={s.message}><Text style={s.author}>{m.who}</Text><Text style={s.copy}>{m.text}</Text></View>)}
        </ScrollView>
        {party && <View style={s.invite}><Text style={s.author}>{host} · Game invite</Text><Text style={s.sub}>{partyLabel}</Text>
          <Button gold label={joined?(full?'Match ready':'View party'):'Join game'} onPress={()=>{if(joined)showInvitation(true);else join();}}/></View>}
        <Button label="Start a game" onPress={()=>{setChat(!compact);select((visit && visit!=='station' && 'house' in visit && visit.house.game) || findGame('marriage'));}}/>
        <View style={s.compose}><TextInput accessibilityLabel="Chat message" placeholder="Message Chautari" placeholderTextColor="#a6b5b1" value={draft} maxLength={240} onChangeText={setDraft} onSubmitEditing={send} style={s.input}/><Button label="Send" onPress={send}/></View>
      </View>}
    </View>
    {!!notice && <Text pointerEvents="none" style={s.notice}>{notice}</Text>}
    {shop && <Shop initial="games" game={shop} close={()=>setShop(undefined)}/>}
    {!!photo && <View style={s.scrim}><Image source={{uri:photo}} style={{flex:1}} resizeMode="contain"/>
      <Button label="Close photo" onPress={()=>setPhoto('')}/></View>}
    {panel && <View style={s.scrim}><ScrollView contentContainerStyle={s.modalWrap}><View style={s.panel}>
      <Text style={s.heading}>{panel}</Text>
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
      {panel==='Bus stop' && <Text style={s.copy}>The local bus calls here every 36 seconds.</Text>}
      <Button label="Back to Chautari" onPress={()=>setPanel(undefined)}/>
    </View></ScrollView></View>}
    {directory && <View style={s.scrim}><ScrollView contentContainerStyle={s.modalWrap}><View style={s.panel}>
      <Text style={s.heading}>Visit a game house</Text>
      {districts.map(kind=><View key={kind}><Text style={s.author}>{districtNames[kind]}</Text>
        <View style={s.houseList}>{houses.filter(h=>h.game.kind===kind).map(h=><Button key={h.game.slug} label={nameOf(h.game)}
          onPress={()=>{setDirectory(false);setChat(!compact && chat);setVisit({house:h});}}/>)}</View></View>)}
      <Text style={s.author}>Around Chautari</Text>
      <View style={s.houseList}>
        {placeNames.map(name=><Button key={name} label={name} onPress={()=>{setDirectory(false);setVisit({place:name});}}/>)}
        <Button label="Police station" onPress={()=>{setDirectory(false);setVisit('station');}}/>
      </View>
      <Button label="Back to Chautari" onPress={()=>setDirectory(false)}/>
    </View></ScrollView></View>}
    {(inspect || (invitation && party)) && <View style={s.scrim}><ScrollView contentContainerStyle={s.modalWrap}><View style={s.panel}>
      {inspect ? <><Text style={s.author}>Host a game</Text><Text style={s.heading}>{nameOf(inspect)}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator style={{maxHeight:55}}>{games.map(g=><Button key={g.slug} label={nameOf(g)} gold={inspect.slug===g.slug} onPress={()=>select(g)}/>)}</ScrollView>
        <Text style={s.copy}>Players needed</Text><ScrollView horizontal style={{maxHeight:55}}>{partySizes(inspect).map(n=><Button key={n} label={String(n)} gold={capacity===n} onPress={()=>setCapacity(n)}/>)}</ScrollView>
        <Button gold label="Invite Chautari" onPress={hostGame}/></> : party && <>
          <Text style={s.author}>{host}’s party</Text><Text style={s.heading}>{partyLabel}</Text><Text style={s.copy}>{party.members.join('  ·  ')}</Text>
          <Button gold label={joined?'Leave party':'Accept invite'} onPress={joined?leave:join}/></>}
      <Button label="Back to Chautari" onPress={()=>{setInspect(null);showInvitation(false);}}/>
    </View></ScrollView></View>}
  </SafeAreaView>;
}

const s=StyleSheet.create({
  notice:{position:'absolute',top:64,alignSelf:'center',padding:10,backgroundColor:'#17392f',borderRadius:9,color:'#ffedbb',fontWeight:'bold'},
  screen:{flex:1,backgroundColor:'#153b36'},grow:{flex:1},center:{alignItems:'center'},
  header:{flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:12,paddingVertical:5,backgroundColor:'#163c36'},
  heading:{fontFamily:'Lilita',fontSize:26,color:'#fff5d8'},sub:{fontFamily:'Lilita',fontSize:18,color:'#fff1ce'},
  meta:{fontSize:12,color:'#c2ded0'},body:{flex:1,flexDirection:'row'},
  houseList:{flexDirection:'row',flexWrap:'wrap'},
  nav:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',backgroundColor:'#204d41',paddingHorizontal:12,minHeight:48},
  button:{minHeight:44,minWidth:44,alignItems:'center',justifyContent:'center',backgroundColor:'#31574e',paddingHorizontal:12,borderRadius:10,margin:2},
  buttonText:{color:'#fff5de',fontWeight:'800'},gold:{backgroundColor:'#f6cb78'},ink:{color:'#323523'},
  chat:{width:265,maxWidth:'85%',padding:10,gap:5,backgroundColor:'#18372f',borderLeftWidth:1,borderColor:'#729584'},
  drawer:{position:'absolute',right:0,top:0,bottom:0,zIndex:200},message:{marginVertical:5},author:{fontWeight:'800',color:'#eac37e',fontSize:12},
  copy:{color:'#f3f5ea',fontSize:14},invite:{borderRadius:12,padding:8,gap:2,backgroundColor:'#284c3e',borderWidth:1,borderColor:'#8d986a'},
  compose:{flexDirection:'row',alignItems:'center'},input:{flex:1,color:'white',backgroundColor:'#0f2c25',borderRadius:8,padding:8,minHeight:44},
  scrim:{...StyleSheet.absoluteFill,zIndex:500,backgroundColor:'#081c16b8'},modalWrap:{flexGrow:1,justifyContent:'center',alignItems:'center',padding:12},
  panel:{width:'100%',maxWidth:440,borderRadius:18,padding:16,gap:7,backgroundColor:'#1d4135',borderWidth:1,borderColor:'#c0a36d'},
});
