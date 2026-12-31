// A mill or a food station: what it can make, what is being made, and what is ready.
import { Text, View } from 'react-native';
import { level, type Farm, type Thing } from '../farm';
import { goods } from '../goods';
import { slots, stations, type StationId } from '../stations';
import { Btn, Coins, Icon, Row, Window, ink, s, time } from './parts';

type Props = { thing: Thing; farm: Farm; now: number; cook: (what: string) => void; collect: () => void; tools: React.ReactNode; close: () => void };
export function Station({ thing, farm, now, cook, collect, tools, close }: Props) {
  const station = stations[thing.kind as StationId],
    jobs = thing.jobs ?? [];
  const lv = level(farm.xp);
  const ready = jobs.filter((j) => j.until <= now).length;
  return (
    <Window title={station.name + ' · ' + station.np} icon={thing.kind} close={close} tools={tools} wide>
      <View style={s.panel}>
        <Row style={{ justifyContent: 'center', gap: 10 }}>
          {Array.from({ length: slots }, (_, i) => {
            const job = jobs[i];
            const left = job ? (job.until - now) / 1000 : 0;
            const from = Math.max(0, (jobs[i - 1]?.until ?? 0) - now) / 1000;
            return (
              <View key={i} style={{ alignItems: 'center', width: 74 }}>
                <View style={{ width: 54, height: 54, borderRadius: 12, borderWidth: 2, borderColor: '#C79A5B', backgroundColor: job ? '#FFE9B0' : '#F0DDB2', alignItems: 'center', justifyContent: 'center' }}>
                  {job && <Icon id={job.what} size={44} dim={left > 0} />}
                </View>
                <Text style={s.note}>{!job ? 'Empty' : left <= 0 ? 'Ready' : from > 0 ? 'Next' : time(left)}</Text>
              </View>
            );
          })}
          <Btn bright title={ready ? 'Collect ' + ready : 'Collect'} disabled={!ready} onPress={collect} />
        </Row>
      </View>
      <View style={s.wrap}>
        {Object.entries(station.recipes).map(([id, r]) => {
          const locked = r.level > lv;
          const enough = Object.entries(r.needs).every(([need, n]) => (farm.stock[need] ?? 0) >= n);
          return (
            <View key={id} style={[s.card, { width: 164 }, locked && s.locked]}>
              <Row style={{ gap: 6 }}>
                <Icon id={id} size={54} dim={locked} />
                <View style={{ flex: 1 }}>
                  <Text style={[s.name, { textAlign: 'left' }]}>{r.name}</Text>
                  <Text style={[s.np, { textAlign: 'left' }]}>{r.np}</Text>
                </View>
              </Row>
              {locked ? (
                <View style={s.lock}><Text style={s.lockText}>Level {r.level}</Text></View>
              ) : (
                <>
                  <Row style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
                    {Object.entries(r.needs).map(([need, n]) => {
                      const have = farm.stock[need] ?? 0;
                      return (
                        <Row key={need} style={{ gap: 1 }}>
                          <Icon id={need} size={26} />
                          <Text accessibilityLabel={goods[need].name + ', ' + have + ' of ' + n} style={[s.note, { color: have >= n ? '#3B7A1E' : '#B3261E' }]}>{have}/{n}</Text>
                        </Row>
                      );
                    })}
                  </Row>
                  <Row style={{ gap: 8 }}>
                    <Text style={s.note}>{time(r.seconds)}</Text>
                    <Coins amount={goods[id].sell} size={13} color={ink} />
                  </Row>
                  <Btn small bright title={jobs.length >= slots ? 'Full' : 'Make'} label={'Make ' + r.name} disabled={!enough || jobs.length >= slots} onPress={() => cook(id)} />
                </>
              )}
            </View>
          );
        })}
      </View>
    </Window>
  );
}
