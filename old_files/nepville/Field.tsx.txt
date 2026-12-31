import { Image, View } from 'react-native';

export function timeLabel(seconds:number) {
  return seconds<60?seconds+'s':Math.floor(seconds/60)+'m'+(seconds%60?' '+seconds%60+'s':'');
}

// One decoded image per atlas. Clip at the gutters between the painted sprites.
export function produceSprite(id:number) {
  if(id>=40)return [49,3,20][id-40]??35;
  if(id<25)return id;
  if(id<29)return 41+id-25;
  if(id<33)return 37+id-29;
  return 45+id-33;
}
export function Sprite({id,size}:{id:number;size:number}) {
  const crop=id<25, kitchen=id>=41, cols=crop?5:4, index=crop?id:kitchen?id-41:id-25;
  const row=Math.floor(index/cols),col=index%cols;
  const x=crop?[0,252,504,743,992]:kitchen?[0,307,627,939]:[0,317,627,938];
  const y=crop?[0,253,500,745,991]:kitchen?[0,308,610,936]:[0,312,630,939];
  const scale=size/(1254/cols);
  return <View pointerEvents="none" style={{width:size,height:size,overflow:'hidden'}}>
    <Image resizeMode="stretch" fadeDuration={0} source={crop?require('../../assets/nepville/crops.png'):kitchen?require('../../assets/nepville/kitchen.png'):require('../../assets/nepville/farm.png')}
      style={{position:'absolute',width:1254*scale,height:1254*scale,left:-x[col]*scale,top:-y[row]*scale}}/>
  </View>;
}
