import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useIsFocused, useRouter } from 'expo-router';
import { profileKey, totals } from '@/src/account/model';
import { useSaveStore } from '@/src/account/AccountProvider';
import { useWallet } from '@/src/arcade/WalletProvider';
import { useProgress } from '@/src/arcade/ProgressProvider';
import { icons, shopIcon } from '@/src/arcade/shopArt';
import { Portrait } from '@/src/character/Stage';

export const dusk = { ink:'#191838', plum:'#38316C', gold:'#FFC552', coral:'#FF6576', paper:'#FFF9ED' };
const {ink,plum,gold,coral,paper}=dusk;
const symbols = {
  cycle: <><Circle cx={7} cy={21} r={6} stroke={paper} strokeWidth={2.4} fill="none"/><Circle cx={25} cy={21} r={6} stroke={paper} strokeWidth={2.4} fill="none"/><Path d="M7 21L12 11L17 21H7M17 21L22 11H12L10 7M7 7H13M25 21L21 6H26" fill="none" stroke={gold} strokeWidth={2.3} strokeLinejoin="round" strokeLinecap="round"/></>,
  chat: <><Path fill={gold} d="M3 12Q3 5 11 5H23Q30 5 30 12V18Q30 25 23 25H14L6 30L7 24Q3 23 3 18Z"/>{[10,16,22].map(x=><Circle key={x} cx={x} cy={15} r={1.8} fill={ink}/>)}</>,
  games: <><Path fill={paper} d="M2 23L5 11Q6 6 11 7Q16 9 21 7Q26 6 27 11L30 23Q29 30 21 22H11Q3 30 2 23Z"/><Path d="M7 15H15M11 11V19" stroke={ink} strokeWidth={3}/><Circle cx={21} cy={17} r={2} fill={coral}/><Circle cx={25} cy={13} r={2} fill="#D68800"/></>,
  map: <><Path fill={paper} d="M2 8L11 4L21 8L30 4V25L21 29L11 25L2 29Z"/><Path fill="#C2A7FF" d="M11 4L21 8V29L11 25Z"/><Path fill={coral} stroke={ink} strokeWidth={1.4} d="M17 22Q9 14 9 10A8 8 0 0 1 25 10Q25 14 17 22Z"/><Circle cx={17} cy={10} r={3} fill={paper}/></>,
  emote: <><Circle cx={16} cy={16} r={13} fill={gold}/><Path d="M9 17Q16 20 23 17Q22 25 16 25Q10 25 9 17" fill={ink}/><Path d="M9 14Q11 9 13 14M19 14Q21 9 23 14" fill="none" stroke={ink} strokeWidth={2.4} strokeLinecap="round"/></>,
  camera: <><Path fill={paper} d="M2 12Q2 9 5 9H10L12 5H20L22 9H27Q30 9 30 12V24Q30 27 27 27H5Q2 27 2 24Z"/><Circle cx={16} cy={18} r={7} fill={ink}/><Circle cx={16} cy={18} r={4} fill="#B6A3FF"/><Circle cx={26} cy={13} r={1.7} fill={coral}/></>,
  phone: <><Rect x={8} y={2} width={16} height={28} rx={4} fill={paper}/><Rect x={10} y={6} width={12} height={19} rx={1.5} fill={ink}/><Rect x={13} y={3.4} width={6} height={1.4} rx={0.7} fill={ink}/><Circle cx={16} cy={27.4} r={1.3} fill={ink}/><Rect x={12} y={9} width={3.5} height={3.5} rx={1} fill={gold}/><Rect x={16.5} y={9} width={3.5} height={3.5} rx={1} fill={coral}/><Rect x={12} y={14} width={3.5} height={3.5} rx={1} fill="#85f8cf"/></>,
  settings: <><Path fill={paper} d="M13 2H19L20 6L23 7L27 6L30 11L27 14V18L30 21L27 26L23 25L20 26L19 30H13L12 26L9 25L5 26L2 21L5 18V14L2 11L5 6L9 7L12 6Z"/><Circle cx={16} cy={16} r={7} fill={ink}/><Circle cx={16} cy={16} r={4} fill={gold}/></>,
  send: <Path fill={gold} d="M3 3L30 16L3 29L6 18L20 16L6 14Z"/>,
  close: <Rect x={6} y={15} width={20} height={3} rx={1.5} fill={gold}/>,
};
export function Shortcut({icon,label,onPress,onLongPress,count=0,caption}:{
  icon:keyof typeof symbols|'shop';label:string;onPress:()=>void;onLongPress?:()=>void;count?:number;caption?:string;
}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onLongPress={onLongPress} accessibilityHint={onLongPress?'Hold for rental options':count?count+' unread messages':undefined}
    onPress={onPress} style={({pressed})=>[s.key,(icon==='send'||icon==='close')&&s.flat,pressed&&s.down]}>
    {icon==='shop'?<Image source={shopIcon} style={{width:34,height:34}} resizeMode="contain"/>:
      <Svg width={30} height={30} viewBox="0 0 32 32">{symbols[icon]}</Svg>}
    {caption && <Text style={s.title}>{caption}</Text>}
    {count>0 && <View style={s.badge}><Text style={{color:ink,fontWeight:'900'}}>{count}</Text></View>}
  </Pressable>;
}
export function WorldHeader({width, openShop, openPhone, children}:{
  width:number; openShop:()=>void; openPhone?:()=>void; children?:React.ReactNode;
}){
  const router=useRouter();
  return <View pointerEvents="box-none" style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:6}}>
    <PlayerBadge tiny={width<425}/>
    {children}
    <View style={{flexDirection:'row',alignItems:'center',gap:width<400?4:8}}>
      <Shortcut icon="shop" label="Shop" onPress={openShop}/>
      {openPhone && <Shortcut icon="phone" label="Phone" onPress={openPhone}/>}
      <Shortcut icon="settings" label="Settings" onPress={()=>router.push('/settings')}/>
      <Shortcut icon="games" caption={width>510?'Game list':undefined} label="Game list" onPress={()=>router.push('/catalog')}/>
    </View>
  </View>;
}

function PlayerBadge({tiny}:{tiny:boolean}){
  const {wallet:{coins,cash,farm}}=useWallet();
  const store=useSaveStore(),router=useRouter(),focused=useIsFocused();
  const [name,setName]=useState('Player');
  const {level}=totals(useProgress().data,farm?.xp);
  useEffect(()=>{
    if(!focused)return;
    let active=true;
    store.getItem(profileKey).then(raw=>{
      const value=raw && JSON.parse(raw)?.name;
      if(active)setName(typeof value==='string'&&value?value:'Player');
    }).catch(()=>{if(active)setName('Player');});
    return ()=>{active=false;};
  },[store,focused]);
  return <Pressable accessibilityRole="button" accessibilityLabel={'Profile, '+name+', level '+level+', '+coins+' coins, '+cash+' cash'}
    style={({pressed})=>[s.player,pressed&&s.down]} onPress={()=>router.push('/profile')}>
    <View style={s.face}><Portrait still/></View>
    <View style={{flexShrink:1}}>
      {!tiny && <Text numberOfLines={1} style={[s.title,{maxWidth:132}]}>{name} · Lv {level}</Text>}
      <View style={{flexDirection:tiny?'column':'row',gap:tiny?1:9}}>
        {(['coins','cash'] as const).map(kind=><View key={kind} style={{flexDirection:'row',alignItems:'center',gap:3}}>
          <Image source={icons[kind]} style={{width:17,height:17}}/>
          <Text numberOfLines={1} style={{fontWeight:'900',color:kind==='coins'?gold:'#85f8cf',fontSize:13}}>
            {(kind==='coins'?coins:cash).toLocaleString()}
          </Text>
        </View>)}
      </View>
    </View>
  </Pressable>;
}
const plate={backgroundColor:'#191838f2',borderWidth:1.5,borderColor:'#988BD6',boxShadow:'0px 3px 0px #100F2C, 0px 5px 9px #16123144'};
const s=StyleSheet.create({
  key:{...plate,minHeight:46,minWidth:46,paddingHorizontal:7,borderRadius:16,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6},
  flat:{borderWidth:0,backgroundColor:'transparent',boxShadow:'none'},
  down:{transform:[{scale:.93}],backgroundColor:plum},
  title:{fontFamily:'Lilita',color:paper,fontSize:17},
  player:{...plate,borderRadius:27,padding:3,paddingRight:10,gap:8,flexShrink:1,flexDirection:'row',alignItems:'center'},
  face:{width:44,height:44,backgroundColor:plum,borderRadius:22,overflow:'hidden',borderWidth:2,borderColor:gold},
  badge:{position:'absolute',top:-7,right:-6,minWidth:22,height:22,paddingHorizontal:3,borderRadius:12,borderWidth:1.5,borderColor:ink,backgroundColor:coral,alignItems:'center',justifyContent:'center'},
});
