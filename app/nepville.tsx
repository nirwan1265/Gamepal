import {useAccount} from '@/src/account/AccountProvider';
import {accountApi} from '@/src/account/client';
import { useEffect, useRef, useState } from 'react';
import { Animated, Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams,useRouter } from 'expo-router';
import { useWallet } from '@/src/arcade/WalletProvider';
import { catalog, fencePrice, fences, goods, newFarm, nextLand, recipes, type FarmAction } from '@/src/nepville/farm';
import { FishingPier } from '@/src/lounge/FishingPier';
import {sites,requiredLevel,level,layout,bedPrice} from '@/src/nepville/land';
import {previews} from '@/src/nepville/previews';
import { FarmStage } from '@/src/nepville/FarmStage';
import { useWorld } from '@/src/world/useWorld';
import { growth, stageNames } from '@/src/nepville/plot';
import { Sprite, timeLabel, produceSprite } from '@/src/nepville/Field';

type Panel='Seeds'|'Trees'|'Animals'|'Barn'|'Bus'|'Fences'|'Mills'|'Expand';
const hints:Record<Panel,string>={
  Seeds:'Choose a crop for this soil patch.',
  Trees:'Buy once. Pick the fruit and the tree grows another crop.',
  Animals:'Buy once. Collect each product to start the next batch.',
  Barn:'Sell your harvest for coins or process crops at the mills.',
  Bus:'Choose your destination.', Fences:'Choose a fence for your farm.', Mills:'Process harvested crops and sell the goods from your barn.',
  Expand:'New beds are permanent. Your planted crops stay in place.',
};
const wood='#552B19',paper='#FFF3D0',gold='#FFCD4C',ink='#432312';
function Button({title,icon,action,bright=false,disabled=false,label}:{title:string;icon?:number;action:()=>void;bright?:boolean;disabled?:boolean;label?:string}){
  return <Pressable accessibilityLabel={label??title} accessibilityRole="button" disabled={disabled} onPress={action}
    style={({pressed})=>[s.button,bright&&s.bright,disabled&&s.disabled,pressed&&s.down]}>
    {icon!==undefined&&<Sprite size={33} id={icon}/>}
    <Text style={[s.buttonText,bright&&s.dark]}>{title}</Text>
  </Pressable>;
}
function Coin({amount}:{amount:number}){
  return <View style={s.row}><Sprite id={52} size={25}/><Text style={s.title}>{amount.toLocaleString()}</Text></View>;
}

export default function Nepville(){
  const router=useRouter();
  const {wallet,ready,busy,failed,farm}=useWallet();
  const [seed,setSeed]=useState(0);
  const [panel,show]=useState<Panel>();
  const [now,setNow]=useState(Date.now);
  const [notice,setNotice]=useState('');
  const [focus,setFocus]=useState<number>();
  const fade=useRef(new Animated.Value(0)).current;
  const [starter]=useState(newFarm);
  const {guest:localGuest,friend}=useLocalSearchParams<{guest?:string;friend?:string}>();
  const {session}=useAccount();
  const [visit,setVisit]=useState<{name:string;farm:ReturnType<typeof newFarm>}>();
  const [visitError,setVisitError]=useState('');
  useEffect(()=>{
    if(!friend)return;
    let live=true;
    setVisit(undefined);setVisitError('');
    if(!session){setVisitError('Sign in to visit this farm.');return;}
    accountApi<{name:string;farm:ReturnType<typeof newFarm>}>(session.user,{action:'visitFarm',other:friend})
      .then(result=>{if(live)setVisit(result);}).catch(()=>{if(live)setVisitError('Friend’s farm unavailable.');});
    return ()=>{live=false;};
  },[session,friend]);
  const guest=friend?(visit?.name||friend):localGuest;
  const [guestFarm]=useState(()=>{const f=newFarm();const n=Array.from(guest??'').reduce((v,c)=>v*31+c.charCodeAt(0),0)>>>0;
    f.beds=f.beds.map((_,i)=>({id:(n%25+i*7)%25,readyAt:0}));f.fence=n%fences.length;f.barnLevel=1+n%4;return f;});
  const data=visit?.farm??(guest?guestFarm:wallet.farm??starter);
  const [preview,choose]=useState<number>();
  const [fishing,setFishing]=useState(false);
  const locations=layout(data);
  const available=(id:number)=>!locations.includes(id)&&requiredLevel(sites[id])<=level(data.xp);
  function startPlacement(){const id=sites.findIndex((_,i)=>available(i));if(id<0)return tell('Next field unlocks at a higher level');open();choose(id);}
  async function confirm(){if(preview===undefined||busy||!available(preview))return;
    if(await act({type:'place',site:preview},'Bed placed')){
      const next=sites.map((_,id)=>id).filter(id=>id!==preview&&available(id)).sort((a,b)=>Math.hypot(sites[a].x-sites[preview].x,sites[a].z-sites[preview].z)-Math.hypot(sites[b].x-sites[preview].x,sites[b].z-sites[preview].z))[0];
      choose(next);
    }
  }
  const count=data.stock.reduce((a,b)=>a+b,0);
  const {width,height}=useWindowDimensions();
  const inset=useSafeAreaInsets();
  const w=width-inset.left-inset.right-16, h=height-inset.top-inset.bottom;
  // Shared top bar: profile, shop, phone, settings and game list.
  const world=useWorld({place:'Nepville',noCalls:!!panel||fishing});
  const narrow=w<630;
  const short=h<410;
  const [watch,watchBed]=useState<number>();
  const watched=watch===undefined?null:data.beds[watch];
  useEffect(()=>{
    const tick=setInterval(()=>setNow(Date.now()),1000);
    return ()=>clearInterval(tick);
  },[]);
  function tell(message:string) {
    setNotice(message);
    fade.setValue(1);
    Animated.sequence([Animated.delay(1700),Animated.timing(fade,{toValue:0,duration:360,useNativeDriver:true})]).start();
  }
  function open(p?:Panel,id?:number){setFocus(id);show(p);fade.setValue(0);}
  async function act(a:FarmAction,message:string,close=false){
    if(guest||busy||!ready)return;
    if(!await farm(a)){tell('Could not save. Try again.');return;}
    setNow(Date.now());
    if(close)open();
    tell(message);
    return true;
  }
  async function tap(area:'beds'|'yard',index:number){
    if(guest)return;
    const p=data[area][index];
    watchBed(area==='beds'?index:undefined);
    if(!p){
      if(area==='yard')return open(index<4?'Trees':'Animals',25+index);
      return open('Seeds',index);
    }
    const info=catalog[p.id];
    if(Date.now()<p.readyAt)return tell(info.produce+' ready in '+timeLabel(Math.ceil((p.readyAt-now)/1000)));
    return act({type:'collect',area,index},info.produce+' in barn   +'+info.xp+' XP');
  }
  function shop(source:'Seeds'|'Trees'|'Animals'){
    return catalog.map((item,id)=>{
      if(item.source!==source)return null;
      const seedItem=source==='Seeds',owned=!seedItem&&!!data.yard[id-25];
      const canBuy=wallet.coins>=item.cost;
      return <View key={id} style={[s.card,(id===focus||id===seed)&&s.chosen]}>
        <Sprite id={id} size={short?55:76}/>
        <Text style={s.name}>{item.name}</Text>
        <Text style={s.note}>{timeLabel(item.seconds)} · {item.xp} XP</Text>
        <Text style={s.note}>{seedItem?'Sells for':item.produce+' ·'} {item.sell} coins</Text>
        {owned?<Button bright disabled={busy||data.yard[id-25]!.readyAt>now}
          title={data.yard[id-25]!.readyAt>now?timeLabel(Math.ceil((data.yard[id-25]!.readyAt-now)/1000)):'Collect'}
          action={()=>{open();void tap('yard',id-25);}}/>:
        <Button bright disabled={busy||!canBuy} label={(seedItem?'Select ':'Buy ')+item.name}
          title={!canBuy?'Need '+item.cost:(seedItem?'Select':'Buy')+' · '+item.cost}
          action={()=>seedItem?(focus!==undefined&&act({type:'plant',bed:focus,id},item.name+' planted',true)):
            act({type:'buy',id},item.name+' added',true)}/>}
      </View>;
    });
  }
  const exit=()=>router.canGoBack()?router.back():router.replace('/lounge');
  if(friend&&!visit)return <View style={[s.screen,{justifyContent:"center",alignItems:"center"}]}><Text style={s.title}>{visitError||"Visiting farm…"}</Text><Button title="Back" action={exit}/></View>;
  return <View style={s.screen}>
    <FarmStage preview={preview} choose={choose} fish={()=>!guest&&setFishing(true)} data={data} seed={seed} onTap={tap} open={p=>{if(!guest||p==='Bus')open(p);}} paused={!!panel||fishing||!ready||world.busy}/>
    <View pointerEvents="box-none" style={[s.bar,{width:w,top:inset.top+7,left:inset.left+8,flexDirection:'column',alignItems:'stretch',gap:6}]}>
          {world.top(<View style={[s.panel,short&&s.row]}>
            <Text style={s.title}>{guest?guest+'’s farm':'Nepville'}</Text>
            <Text style={s.xp}>Lv {1+Math.floor(data.xp/100)} · {data.xp} XP</Text>
            {!short&&<View style={s.track}><View style={{width:(data.xp%100)+'%' as `${number}%`,height:4,backgroundColor:gold}}/></View>}
          </View>,w)}
          <View pointerEvents="box-none" style={{flexDirection:'row'}}><Button title={guest?'Leave visit':'Bus stop'} action={()=>guest?exit():open('Bus')}/></View>
        </View>
    {!guest&&<View style={{position:'absolute',bottom:inset.bottom+6,alignSelf:'center',maxWidth:narrow?w:w-190,alignItems:'center'}}>
      {watched&&<Pressable accessibilityRole="button" accessibilityLabel="Dismiss growth details" onPress={()=>watchBed(undefined)} style={s.stage}>
        <Text style={s.xp}>{catalog[watched.id].name} · {stageNames[growth(watched,now)]} · {now>=watched.readyAt?'Tap plant to harvest':timeLabel(Math.ceil((watched.readyAt-now)/1000))+' left'}  ×</Text>
        <View style={s.row}>{stageNames.map((name,i)=><View key={name} style={[s.segment,{backgroundColor:i<=growth(watched,now)?gold:'#8a6240'}]}/>)}</View>
      </Pressable>}
      {preview!==undefined?<View style={s.row}><Button title={locations.includes(preview)?'Occupied':!available(preview)?'Level '+requiredLevel(sites[preview]):'✓ Place · '+bedPrice} bright disabled={!available(preview)||busy||wallet.coins<bedPrice} action={confirm}/><Button title="Done" action={()=>choose(undefined)}/></View>:<ScrollView horizontal contentContainerStyle={s.dock} showsHorizontalScrollIndicator={false}>
          <Button icon={w<820?undefined:35} title={narrow?'Barn':'Barn · '+count} label="Barn" action={()=>open('Barn')}/>
          <Button title="Mills" action={()=>open('Mills')}/><Button title="Fences" action={()=>open('Fences')}/>
          <Button icon={w<820?undefined:55} title='Add soil' action={()=>open('Expand')}/>
        </ScrollView>}
    </View>}
    {fishing&&<View style={[StyleSheet.absoluteFill,{zIndex:100}]}><FishingPier returnLabel="Back to Nepville" close={()=>setFishing(false)}/></View>}
    {(panel==='Fences'||panel==='Mills')&&<View style={[s.shelf,{paddingBottom:inset.bottom+4}]}>
      <View style={s.panelBar}><Text style={s.title}>{panel==='Fences'?'Fences':'Farm buildings'}</Text><Coin amount={wallet.coins}/><Button title="✕" label="Close" action={()=>open()}/></View>
      <ScrollView horizontal contentContainerStyle={s.dock}>
        {panel==='Fences'?fences.map((name,id)=>{
          const price=fencePrice(data,id),selected=(data.fence??0)===id;
          return <Pressable key={id} accessibilityRole="button" accessibilityLabel={name} disabled={busy||selected||price>wallet.coins}
            style={[s.card,{width:140},selected&&s.chosen]} onPress={()=>act({type:'fence',style:id},name+' installed')}>
            <Image source={previews[id]} resizeMode="contain" style={{width:115,height:62}}/>
            <Text style={s.name}>{name}</Text><Text style={s.note}>{selected?'Installed':price?price+' coins':'Owned · Equip'}</Text>
          </Pressable>;
        }):['Juice house','Grinder mill'].map((name,building)=><View key={name} style={[s.card,{width:building?300:200}]}>
          <Image source={previews[25+building]} resizeMode="contain" style={{width:106,height:60}}/>
          <Text style={s.name}>{name}</Text><View style={s.row}>{(building?[8,9]:[7]).map(recipe=>{
            const r=recipes[recipe],id=r.needs[0];
            return <View key={id} style={{alignItems:'center'}}><Text style={s.note}>{catalog[id].produce} · {data.stock[id]} available</Text>
              <Button title={r.produce} disabled={busy||!data.stock[id]} action={()=>act({type:'make',recipe},r.produce+' in barn · +10 XP')}/></View>;
          })}</View></View>)}
      </ScrollView></View>}
    {panel&&panel!=='Mills'&&panel!=='Fences'&&<View style={[s.shade,{paddingTop:inset.top+6,paddingBottom:inset.bottom+6}]}>
      <View style={[s.window,{width:Math.min(946,w)}]}>
        <View style={s.panelBar}>
          <Text style={s.title}>{panel}</Text><Coin amount={wallet.coins}/>
          <Button title="✕" label="Close" action={()=>open()}/>
        </View>
        <View style={{maxHeight:54}}>
          <ScrollView horizontal contentContainerStyle={s.tabs}>
            {((panel==='Bus'||panel==='Seeds'?[]:['Trees','Animals','Barn','Mills','Fences','Expand']) as Panel[]).map(tab=>
              <Button key={tab} bright={tab===panel} title={tab} label={tab+' tab'} action={()=>open(tab)}/>)}
          </ScrollView>
        </View>
        <ScrollView key={panel} contentContainerStyle={s.contents}>
          <Text style={s.hint}>{hints[panel]}</Text>
          <View style={s.grid}>
            {panel==='Bus'&&!guest&&<Button bright title="Board bus to Kathmandu" action={()=>router.dismissTo('/kathmandu')}/>}
            {panel==='Bus'&&<Button bright title="Board bus to Chautari" action={()=>{if(guest)exit();else router.replace({pathname:'/lounge',params:{arrival:'bus'}});}}/>}

            {panel==='Barn'&&<View style={s.card}><Text style={s.name}>Storage house · Level {data.barnLevel??1}</Text>{(data.barnLevel??1)<4&&<Button title={'Upgrade · '+100*(data.barnLevel??1)} disabled={wallet.coins<100*(data.barnLevel??1)} action={()=>act({type:'upgrade'},'Storage house upgraded')}/>}</View>}
            {(panel==='Seeds'||panel==='Trees'||panel==='Animals')&&shop(panel)}
            {panel==='Expand'&&<View style={[s.card,{width:'92%'}]}>
              <Text style={s.name}>Drag the soil into position, then confirm</Text>
              <Text style={s.note}>New fields at levels 5, 15 and 30 · Riverside fishing at level 10</Text>
              <Button bright disabled={wallet.coins<bedPrice} title={'Place soil · '+bedPrice+' coins each'} action={startPlacement}/>
            </View>}
            {panel==='Barn'&&!count&&<View style={s.empty}>
              <Sprite id={35} size={89}/><Text style={s.name}>Your barn is empty</Text>
              <Text style={s.note}>Tap ripe crops, fruit trees or animals to collect produce.</Text>
            </View>}
            {panel==='Barn'&&data.stock.map((amount,id)=>{
              if(!amount)return null;
              const {produce,sell}=goods[id];
              return <View key={id} style={s.card}>
                <Sprite id={produceSprite(id)} size={66}/>
                <Text style={s.name}>{produce} ×{amount}</Text>
                <Button bright title={'Sell · '+sell} disabled={busy} label={'Sell '+produce}
                  action={()=>act({type:'sell',id,amount:1},'+'+sell+' coins')}/>
                {amount>1&&<Button title={'Sell all · '+sell*amount} disabled={busy}
                  action={()=>act({type:'sell',id,amount},'+'+sell*amount+' coins')}/>}
              </View>;
            })}

          </View>
        </ScrollView>
      </View>
    </View>}
    <Animated.View pointerEvents="none" style={[s.toast,{opacity:!ready||failed?1:fade,top:panel?'44%':'21%'}]}>
      <Text accessibilityLiveRegion="polite" style={s.buttonText}>{failed?'Farm save unavailable':!ready?'Opening farm…':notice}</Text>
    </Animated.View>
    {world.overlays}
  </View>;
}
const s=StyleSheet.create({
  stage:{backgroundColor:wood,borderRadius:12,alignItems:'center',justifyContent:'center',minHeight:44,gap:5,paddingHorizontal:10},
  segment:{width:38,height:5,borderRadius:4},
  screen:{flex:1,backgroundColor:'#302118'},
  bar:{position:'absolute',flexDirection:'row',alignItems:'flex-start',justifyContent:'space-between',zIndex:2},
  panel:{backgroundColor:wood,borderColor:'#F7C979',borderWidth:2,borderRadius:18,paddingHorizontal:15,paddingVertical:6,alignItems:'center',minHeight:44,justifyContent:'center'},
  title:{color:paper,fontFamily:'Lilita',fontSize:21},
  xp:{fontSize:12,fontWeight:'800',color:'#FFDE86'},
  track:{width:'100%',height:4,marginTop:3,backgroundColor:'#301910',borderRadius:4,overflow:'hidden'},
  row:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:4},
  dock:{alignItems:'center',gap:6,paddingHorizontal:4,paddingVertical:2},
  button:{backgroundColor:wood,paddingHorizontal:12,minWidth:44,minHeight:45,borderColor:'#E8AF60',borderWidth:2,borderBottomWidth:4,borderRadius:15,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:5},
  bright:{backgroundColor:gold,borderColor:'#B55D15'},
  buttonText:{fontSize:16,fontFamily:'Lilita',color:paper,textAlign:'center'},
  dark:{color:ink},disabled:{opacity:.65},down:{transform:[{translateY:2}]},
  shelf:{position:'absolute',bottom:0,left:0,right:0,zIndex:4,backgroundColor:'#E7BB78',borderTopLeftRadius:16,borderTopRightRadius:16,overflow:'hidden'},
  shade:{...StyleSheet.absoluteFill,zIndex:4,alignItems:'center',justifyContent:'center',backgroundColor:'#22153097'},
  window:{maxHeight:'100%',backgroundColor:'#E7BB78',borderColor:wood,borderWidth:4,borderRadius:19,overflow:'hidden'},
  panelBar:{backgroundColor:wood,paddingHorizontal:12,paddingVertical:4,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  tabs:{gap:5,paddingHorizontal:8,paddingVertical:4,flexGrow:1,justifyContent:'center'},
  contents:{padding:9,alignItems:'center',gap:10},
  hint:{color:ink,fontSize:14,fontWeight:'700',textAlign:'center'},
  grid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:9,width:'100%'},
  card:{alignItems:'center',justifyContent:'center',gap:5,width:156,borderRadius:15,padding:8,borderColor:'#B37237',borderWidth:2,backgroundColor:paper},
  chosen:{borderColor:'#567320',backgroundColor:'#F4FFBE'},
  empty:{alignItems:'center',paddingVertical:9,gap:6},
  name:{fontFamily:'Lilita',fontSize:18,color:ink,textAlign:'center'},
  note:{fontSize:13,fontWeight:'700',color:wood,textAlign:'center'},
  toast:{position:'absolute',zIndex:5,alignSelf:'center',backgroundColor:wood,padding:10,borderRadius:14,borderColor:gold,borderWidth:2},
});
