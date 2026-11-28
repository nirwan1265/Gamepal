import { useRef } from 'react';
import { PanResponder, Platform, StyleSheet, Text, View } from 'react-native';

export function pullPower(distance: number) { return Math.max(0,Math.min(1,distance/120)); }
type Props={ disabled: boolean; power: number; onPower: (p:number)=>void; onDragging:(active:boolean)=>void; onShoot:(p:number)=>void };
export function CarromPower(props:Props) {
  const live=useRef(props);live.current=props;
  const value=useRef(0);
  const pan=useRef(PanResponder.create({
    onStartShouldSetPanResponder:()=>!live.current.disabled,
    onStartShouldSetPanResponderCapture:()=>!live.current.disabled,
    onMoveShouldSetPanResponder:()=>!live.current.disabled,
    onPanResponderTerminationRequest:()=>false,
    onShouldBlockNativeResponder:()=>true,
    onPanResponderGrant:()=>{value.current=0;live.current.onPower(0);live.current.onDragging(true);},
    onPanResponderMove:(_,g)=>{value.current=pullPower(g.dy);live.current.onPower(value.current);},
    onPanResponderRelease:()=>{const p=value.current;live.current.onDragging(false);if(p>=.02)live.current.onShoot(p);else live.current.onPower(0);},
    onPanResponderTerminate:()=>{value.current=0;live.current.onPower(0);live.current.onDragging(false);},
  })).current;
  return <View {...pan.panHandlers} accessibilityLabel="Pull down 120 pixels for full power; release to shoot" style={[s.track,Platform.OS==='web' && {touchAction:'none',userSelect:'none'} as object]}>
    <View pointerEvents="none" style={[s.fill,{height:`${props.power*100}%`}]}/>
    <Text pointerEvents="none" style={s.text}>⇣ {Math.round(props.power*100)}%{'\n'}Pull down</Text>
  </View>;
}
const s=StyleSheet.create({track:{height:180,width:150,alignSelf:'center',backgroundColor:'#D9CBB6',borderRadius:12,overflow:'hidden',borderWidth:2,borderColor:'#6A3928'},fill:{position:'absolute',top:0,left:0,right:0,backgroundColor:'#D9A232'},text:{textAlign:'center',paddingTop:60,fontSize:19,fontWeight:'900',color:'#302019'}});
