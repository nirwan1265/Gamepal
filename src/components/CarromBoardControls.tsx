import { useRef } from 'react';
import { PanResponder, Platform, StyleSheet, View } from 'react-native';
import { backwardPower, baselineOffset, localPoint, strikerDragMode, type Point } from '@/src/games/carrom/controls';
type Props={size:number;side:number;position:Point;offset:number;angle:number;disabled:boolean;onPlace:(offset:number)=>void;onAim:(angle:number)=>void;onPower:(power:number)=>void;onShoot:(power:number)=>void;onDragging:(active:boolean)=>void};
export function CarromBoardControls(props:Props){
  const live=useRef(props);live.current=props;
  const gesture=useRef<{start:Point;mode:'striker'|'place'|'aim'|'pull';angle:number;offset:number;power:number}>({start:[0,0],mode:'aim',angle:0,offset:0,power:0});
  const pan=useRef(PanResponder.create({
    onStartShouldSetPanResponder:()=>!live.current.disabled,
    onStartShouldSetPanResponderCapture:()=>!live.current.disabled,
    onPanResponderTerminationRequest:()=>false,
    onShouldBlockNativeResponder:()=>true,
    onPanResponderGrant:e=>{
      const p=live.current,point:Point=[e.nativeEvent.locationX/p.size*1000,e.nativeEvent.locationY/p.size*1000];
      const near=Math.hypot(point[0]-p.position[0],point[1]-p.position[1])*p.size/1000<=26;
      const local=localPoint(point,p.side);
      const mode=near?'striker':Math.abs(local[1]-850)<60?'place':'aim';
      gesture.current={start:point,mode,angle:p.angle,offset:p.offset,power:0};p.onPower(0);p.onDragging(true);
      if(mode==='place')p.onPlace(baselineOffset(point,p.side));
      if(mode==='aim')p.onAim(Math.atan2(point[1]-p.position[1],point[0]-p.position[0]));
    },
    onPanResponderMove:(_,g)=>{
      const p=live.current,s=gesture.current;
      if(s.mode==='striker'){const mode=strikerDragMode(g.dx,g.dy,p.side);if(!mode)return;s.mode=mode;}
      if(s.mode==='pull'){s.power=backwardPower(g.dx,g.dy,s.angle);p.onPower(s.power);return;}
      const point:Point=[s.start[0]+g.dx/p.size*1000,s.start[1]+g.dy/p.size*1000];
      if(s.mode==='place')p.onPlace(baselineOffset(point,p.side));
      else p.onAim(Math.atan2(point[1]-p.position[1],point[0]-p.position[0]));
    },
    onPanResponderRelease:()=>{const p=live.current,s=gesture.current;p.onDragging(false);if(s.mode==='pull'&&s.power>=.02)p.onShoot(s.power);else p.onPower(0);},
    onPanResponderTerminate:()=>{gesture.current.power=0;live.current.onPower(0);live.current.onDragging(false);},
  })).current;
  return <View {...pan.panHandlers} accessibilityLabel="Drag striker along the baseline to position. Tap board to aim. Pull striker backward and release to shoot." style={[StyleSheet.absoluteFill,Platform.OS==='web'&&{touchAction:'none',userSelect:'none'} as object]}/>;
}
