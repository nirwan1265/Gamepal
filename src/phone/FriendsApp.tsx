// The phone's Friends app: what you promised, who you can call, and do not disturb.
import { useEffect, useState } from "react";
import { Image, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { ErrandActions, PhoneButton, type Go } from "./ErrandActions";
import { personOf } from "./FriendCalls";
import { errandText, friendNames, friends, type FriendName } from "./friends";
import { useFriends } from "./FriendsProvider";

const paper = "#fff9ed",
  gold = "#ffc552";

export function FriendsApp({
  coins,
  go,
  call,
  close,
}: {
  coins: number;
  go?: Go;
  call: (who: FriendName) => void;
  close: () => void;
}) {
  const { state, giveUp, setQuiet, seeMissed } = useFriends();
  // Show the missed calls once, then clear the badge.
  const [missed] = useState(state.missed);
  useEffect(seeMissed, [seeMissed]);
  const e = state.errand;
  return (
    <ScrollView contentContainerStyle={{ gap: 8, paddingBottom: 12 }}>
      {e && !e.owed && (
        <View style={[s.card, { borderColor: gold, borderWidth: 2, gap: 8 }]}>
          <View style={s.row}>
            <Image source={personOf(e.who).image} style={s.face} />
            <View style={{ flex: 1 }}>
              <Text style={s.name}>{errandText(e)}</Text>
              <Text style={s.info}>
                {e.who} will give you {e.reward.toLocaleString()} coins
              </Text>
            </View>
          </View>
          <ErrandActions errand={e} go={go} coins={coins} done={close}>
            <PhoneButton tone="bad" title="Cancel" onPress={giveUp} />
          </ErrandActions>
        </View>
      )}
      {friendNames.map((who) => {
        const times = state.helped[who] ?? 0,
          rang = missed.filter((m) => m.who === who).length;
        return (
          <View key={who} style={[s.card, s.row]}>
            <Image source={personOf(who).image} style={s.face} />
            <View style={{ flex: 1 }}>
              <Text style={s.name}>{who}</Text>
              <Text style={[s.info, !!rang && { color: "#ff9aa5" }]}>
                {rang
                  ? `Missed call${rang > 1 ? "s (" + rang + ")" : ""}`
                  : times
                    ? `Helped ${times} time${times > 1 ? "s" : ""}`
                    : friends[who].about}
              </Text>
            </View>
            <View style={{ width: 62 }}>
              <PhoneButton tone="good" title="Call" onPress={() => call(who)} />
            </View>
          </View>
        );
      })}
      <View style={[s.card, s.row]}>
        <View style={{ flex: 1 }}>
          <Text style={s.name}>Do not disturb</Text>
          <Text style={s.info}>Nobody calls you. You can still call them.</Text>
        </View>
        <Switch
          accessibilityLabel="Do not disturb"
          value={state.quiet}
          onValueChange={setQuiet}
          trackColor={{ true: gold, false: "#57518f" }}
        />
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: "#38346c", borderRadius: 14, padding: 9 },
  row: { flexDirection: "row", alignItems: "center", gap: 9 },
  face: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#24224a" },
  name: { color: paper, fontWeight: "800", fontSize: 15 },
  info: { color: "#cfc9ee", fontSize: 12 },
});
