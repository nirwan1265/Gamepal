import { StyleSheet, View } from 'react-native';
import { ARROWS, BASELINE } from '@/src/games/carrom/board';
import type { Point } from '@/src/games/carrom/controls';

export function CarromMarkings({size}:{size:number}) {
  function line(a:Point,b:Point,key:string,color='#523C2D',width=1.5) {
    const dx=(b[0]-a[0])*size/1000,dy=(b[1]-a[1])*size/1000,length=Math.hypot(dx,dy);
    return <View key={key} style={{position:'absolute',left:(a[0]+b[0])*size/2000-length/2,top:(a[1]+b[1])*size/2000-width/2,width:length,height:width,backgroundColor:color,transform:[{rotate:`${Math.atan2(dy,dx)}rad`}]}}/>;
  }
  function rotate([x,y]:Point,side:number):Point {for(let i=0;i<side;i++)[x,y]=[1000-y,x];return [x,y];}
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    {[0,1,2,3].map(side=><View key={side} style={StyleSheet.absoluteFill}>
      {[BASELINE.inner,BASELINE.outer].map(y=>line(rotate([180,y],side),rotate([820,y],side),`base${y}`))}
      {[BASELINE.start,BASELINE.end].map(x=>{const p=rotate([x,850],side);return <View key={x} style={{position:'absolute',left:(p[0]-24)/10+'%' as `${number}%`,top:(p[1]-24)/10+'%' as `${number}%`,width:'4.8%',height:'4.8%',borderRadius:99,backgroundColor:'#AC302C',borderWidth:2,borderColor:'#F8DAB3',outlineWidth:1,outlineColor:'#523C2D'}}/>;})}
    </View>)}
    {ARROWS.map(([a,b],i)=>{
      const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
      const wing=(delta:number):Point=>[a[0]+20*Math.cos(angle+delta),a[1]+20*Math.sin(angle+delta)];
      return <View key={i} style={StyleSheet.absoluteFill}>
        {line(a,b,'shaft')}{line(a,wing(.45),'left')}{line(a,wing(-.45),'right')}
        <View style={{position:'absolute',left:(b[0]-28)/10+'%' as `${number}%`,top:(b[1]-28)/10+'%' as `${number}%`,width:'5.6%',height:'5.6%',borderRadius:99,borderWidth:1,borderRightColor:'transparent',borderColor:'#523C2D',transform:[{rotate:`${angle}rad`}]}}/>
      </View>;
    })}
    <View style={{position:'absolute',left:'38%',top:'38%',width:'24%',height:'24%',borderRadius:999,borderWidth:1,borderColor:'#793E2E'}}/>
    {Array.from({length:16},(_,i)=>{
      const a=i*Math.PI/8,b=a+Math.PI/8;
      const p:Point=[500+Math.cos(a)*(i%2?65:140),500+Math.sin(a)*(i%2?65:140)];
      const q:Point=[500+Math.cos(b)*(i%2?140:65),500+Math.sin(b)*(i%2?140:65)];
      return line(p,q,`star${i}`,'#9F302B',2);
    })}
  </View>;
}
