import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { LiveModel } from '../character/Stage';
import { presets, type Look } from '../character/catalog';
import { useWallet } from '../arcade/WalletProvider';
import type { dealers } from './TableScenery';

type Host = keyof typeof dealers;
const uniforms: Record<Host, Look> = {
  violet: { ...presets[0].look, outfit: 'Gala', hair: 'Bob', fabric: '#742c84', trim: '#e4b34c' },
  navy: { ...presets[0].look, frame: 'Male', outfit: 'Gala', face: 'Oval', hair: 'Quiff', earrings: 'None', lashes: 'Natural', lipstick: 'Natural', fabric: '#203761', trim: '#e1b560' },
  burgundy: { ...presets[0].look, frame: 'Male', outfit: 'Gala', build: 'Full', face: 'Square', hair: 'Sweep', beard: 'Moustache', hairColor: '#b8afa4', earrings: 'None', lashes: 'Natural', lipstick: 'Natural', fabric: '#812738', trim: '#dfaa54' },
};

export function DealerCharacter({ host, serving = false, reacting = false, live = false }: {
  host: Host; serving?: boolean; reacting?: boolean; live?: boolean;
}) {
  const spin = useRef(-0.12);
  const pose = useMemo(() => ({ serving, reacting, violet: host === 'violet' }), [serving, reacting, host]);
  return <View pointerEvents="none" style={{ flex: 1, width: '100%' }}>
    <LiveModel look={uniforms[host]} focus="Detail" spin={spin} still={!live} dealer={pose}
      prop={reacting && host === 'navy' ? 'drink' : serving || (reacting && host === 'burgundy') ? 'card' : 'idle'}/>
  </View>;
}

export function TableHost({ host, serving, tips, children }: { host: Host; serving: boolean; tips: boolean; children: ReactNode }) {
  const { wallet, ready, busy, tip } = useWallet();
  const [message, say] = useState('');
  const [reacting, react] = useState(false);
  useEffect(() => {
    if (!message) return;
    const timeout = setTimeout(() => { say(''); react(false); }, 2800);
    return () => clearTimeout(timeout);
  }, [message]);
  async function thank() {
    const outcome = await tip();
    react(outcome !== false);
    say(outcome === false ? 'Tip unavailable' : outcome === 'bonus' ? 'Thank you! +1,000 coins' :
      host === 'violet' ? 'Thank you!' : host === 'navy' ? 'A drink for you!' : 'Your lucky diamond!');
  }
  return <>
    <View pointerEvents="none" style={{height:"100%", aspectRatio:1}}>
      <DealerCharacter host={host} live serving={serving} reacting={reacting}/>
      {children}
    </View>
    {tips && <Pressable accessibilityRole="button" accessibilityLabel={'Tip '+host+' 10 coins'} disabled={!ready || busy || !!message || wallet.coins < 10}
      onPress={thank} style={{position:'absolute', left:'50%', marginLeft:62, bottom:0, minWidth:60, minHeight:44, justifyContent:'center'}}>
      <Text style={{color:'#fff3c6', backgroundColor:'#372744', borderRadius:9, padding:5, textAlign:'center',fontWeight:'bold'}}>Tip 10 🪙</Text>
    </Pressable>}
    {!!message && <View pointerEvents="none" style={{position:'absolute',left:'50%', marginLeft:62,bottom:35,width:114,backgroundColor:'#fff2d6',padding:5,borderRadius:9}}>
      <Text accessibilityLiveRegion="polite" style={{textAlign:'center',fontWeight:'bold',color:'#40263c'}}>{message}</Text>
    </View>}
  </>;
}
