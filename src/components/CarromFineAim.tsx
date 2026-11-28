import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Point } from '@/src/games/carrom/controls';

/** Inward of the striker, leaving its hit area and backward pull path clear. */
export function CarromFineAim({position,size,side,angle,onAim,disabled}:{position:Point;size:number;side:number;angle:number;onAim:(angle:number)=>void;disabled:boolean}) {
  const inward=-Math.PI/2+side*Math.PI/2;
  const distance=side%2?108:78;
  const x=position[0]/1000*size+Math.cos(inward)*distance;
  const y=position[1]/1000*size+Math.sin(inward)*distance;
  return <View pointerEvents="box-none" style={[s.panel,{left:Math.max(0,Math.min(size-144,x-72)),top:Math.max(0,Math.min(size-62,y-31))}]}>
    <View pointerEvents="none" style={s.arc}/>
    <View style={s.row}>
      <Pressable accessibilityRole="button" accessibilityLabel="Fine aim counterclockwise 0.25 degrees" disabled={disabled} onPress={()=>onAim(angle-Math.PI/720)} style={s.button}><Text style={s.arrow}>↶</Text></Pressable>
      <Text accessibilityLiveRegion="polite" style={s.degrees}>{((angle*180/Math.PI+360)%360).toFixed(2)}°</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Fine aim clockwise 0.25 degrees" disabled={disabled} onPress={()=>onAim(angle+Math.PI/720)} style={s.button}><Text style={s.arrow}>↷</Text></Pressable>
    </View>
    <Text pointerEvents="none" style={s.caption}>FINE AIM · ¼°</Text>
  </View>;
}
const s=StyleSheet.create({panel:{position:'absolute',width:144,height:62},arc:{position:'absolute',left:20,top:0,width:104,height:50,borderTopLeftRadius:60,borderTopRightRadius:60,borderWidth:2,borderBottomWidth:0,borderColor:'#175F53',backgroundColor:'#FFF4DC'},row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:5},button:{width:44,height:44,borderRadius:22,backgroundColor:'#175F53',alignItems:'center',justifyContent:'center'},arrow:{fontSize:25,color:'#FFF8E9',fontWeight:'800'},degrees:{fontSize:11,color:'#173D33',fontWeight:'800'},caption:{alignSelf:'center',fontSize:9,fontWeight:'800',color:'#173D33',backgroundColor:'#FFF4DC',paddingHorizontal:4}});
