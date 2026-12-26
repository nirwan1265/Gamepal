import { Circle,G,Path } from 'react-native-svg';
import { fishTypes } from './fishing';

export function Fish({species,beat=0}:{species:number;beat?:number}){
  const kind=Math.floor(species/4), pattern=species%4;
  const accent=['#207596','#AC3644','#523874','#D25A12'][kind];
  const {color}=fishTypes[kind];
  return <G transform={`scale(1 ${[1,.74,1.24,.59][pattern]})`}>
    <G transform={`rotate(${beat*22} -22 0)`}>
      <Path d="M-20 0 L-43 -15 L-39 0 L-43 15 Z" fill={color} stroke="#133650" strokeWidth={2}/>
    </G>
    <Path d="M11 0 Q12 -25 -6 -20 L0 -5 M11 0 Q12 25 -6 20 L0 5" fill={color} stroke="#133650" strokeWidth={2}/>
    <Path d="M-29 0 Q-9 -14 13 -12 Q36 -9 36 0 Q36 9 13 12 Q-9 14 -29 0Z" fill={color} stroke="#133650" strokeWidth={2}/>
    <Path d="M-19 0 Q0 -13 21 -7 Q4 -4 -19 0" fill="#fff" opacity={.62}/>
    {kind===1&&pattern===0&&[-10,0,10].map(x=><Path key={x} d={`M${x} -9 q6 10 0 18`} stroke="#743338" strokeWidth={4} fill="none"/>)}
    {kind===2&&pattern===0&&<Path d="M29 -3 Q46 -8 46 -20 M29 3 Q46 8 46 20" stroke="#46244D" fill="none" strokeWidth={2}/>}
    {kind===3&&pattern===0&&<Path d="M-12 0 L0 -9 L13 0 L0 9Z" fill="#FF7828"/>}
    {pattern===1&&<Path d="M-28 0 Q-7 -8 17 0 Q-7 7 -28 0 M-40 -11 L-32 -3 L-36 -2Z" fill={accent}/>}
    {pattern===2&&[-13,-3,7,17].map((x,i)=><G key={x}>
      <Circle cx={x} cy={i%2?4:-3} r={3.6} fill={accent}/>
      <Circle cx={x} cy={i%2?-5:4} r={1.7} fill="white"/>
    </G>)}
    {pattern===3&&<Path d="M-39 0 Q-21 -7 -8 0 T18 0" stroke={accent} strokeWidth={4} fill="none"/>}
    {[-6,6].map(y=><Circle key={y} cx={24} cy={y} r={3.3} fill="#142435" stroke="white"/>)}
  </G>;
}
