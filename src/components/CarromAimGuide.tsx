import { View } from 'react-native';
import { aimPreview } from '../games/carrom/aim';
import type { Disc } from '../games/carrom/engine';
import type { Point } from '../games/carrom/controls';

export function CarromAimGuide({discs,origin,angle,size,blocked}:{discs:Disc[];origin:Point;angle:number;size:number;blocked:boolean}) {
  const preview=aimPreview(discs,origin,angle);
  const distance=Math.hypot(preview.end[0]-origin[0],preview.end[1]-origin[1]);
  const count=Math.floor(distance/16),color=blocked?'#A52828':'#12504C';
  const direction=preview.direction;
  return <View pointerEvents="none" style={{position:'absolute',inset:0}} accessibilityLabel={preview.target ? `Initial direction preview for ${preview.target.kind} piece. Later collisions may change its path.` : 'Aim reaches the cushion before a piece.'}>
    {Array.from({length:count},(_,i)=>{const d=30+i*16;return d<distance ? <View key={i} style={{position:'absolute',left:(origin[0]+Math.cos(angle)*d)/10+'%',top:(origin[1]+Math.sin(angle)*d)/10+'%',width:3,height:3,borderRadius:2,backgroundColor:color}}/>:null;})}
    {preview.target && direction && <>
      <View style={{position:'absolute',left:(preview.end[0]-24)/10+'%',top:(preview.end[1]-24)/10+'%',width:'4.8%',height:'4.8%',borderWidth:1,borderStyle:'dashed',borderRadius:99,borderColor:color}}/>
      <View style={{position:'absolute',left:preview.target.x/1000*size+direction[0]*(18/1000*size+27)-23,top:preview.target.y/1000*size+direction[1]*(18/1000*size+27)-7,width:46,height:14,transform:[{rotate:`${Math.atan2(direction[1],direction[0])}rad`}]}}>
        <View style={{position:'absolute',left:0,top:5,width:36,height:4,backgroundColor:color,borderWidth:1,borderColor:'#FFF8E9'}}/>
        <View style={{position:'absolute',right:0,top:0,borderLeftWidth:12,borderTopWidth:7,borderBottomWidth:7,borderLeftColor:color,borderTopColor:'transparent',borderBottomColor:'transparent'}}/>
      </View>
    </>}
  </View>;
}
