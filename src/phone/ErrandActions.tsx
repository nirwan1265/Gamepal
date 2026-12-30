// The buttons that get you to a friend: play their game, walk or take a taxi, or leave for
// Kathmandu first when you are somewhere else. Shared by the call window and the phone.
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Errand } from "./friends";
import { taxiFare } from "./taxi";

export type Go = (errand: Errand, by: "walk" | "taxi") => void;

export function PhoneButton({
  title,
  onPress,
  tone = "plain",
  disabled,
}: {
  title: string;
  onPress: () => void;
  tone?: "plain" | "good" | "bad";
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [s.button, s[tone], disabled && { opacity: 0.45 }, pressed && s.down]}
    >
      <Text style={[s.text, tone === "good" && { color: "#15142c" }]}>{title}</Text>
    </Pressable>
  );
}

export function ErrandActions({
  errand,
  go,
  coins,
  done,
  children,
}: {
  errand: Errand;
  /** Walk or ride to them; only Kathmandu has this. */
  go?: Go;
  coins: number;
  /** Put the phone or the call away. */
  done: () => void;
  children?: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <View style={s.row}>
      {errand.kind === "game" ? (
        <PhoneButton
          tone="good"
          title="Play now"
          onPress={() => {
            done();
            router.push({
              pathname: `/play/${errand.target}` as "/play/ludo",
              params: { mode: "solo", guests: errand.who },
            });
          }}
        />
      ) : go ? (
        <>
          <PhoneButton
            tone="good"
            title="Walk there"
            onPress={() => {
              done();
              go(errand, "walk");
            }}
          />
          <PhoneButton
            title={`Taxi · ${taxiFare} coins`}
            disabled={coins < taxiFare}
            onPress={() => {
              done();
              go(errand, "taxi");
            }}
          />
        </>
      ) : (
        <PhoneButton
          tone="good"
          title="Go to Kathmandu"
          onPress={() => {
            done();
            router.dismissTo("/kathmandu");
          }}
        />
      )}
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  button: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    flexGrow: 1,
  },
  plain: { backgroundColor: "#4a4488" },
  good: { backgroundColor: "#85f8cf" },
  bad: { backgroundColor: "#d93f56" },
  text: { color: "#fff9ed", fontWeight: "800", fontSize: 14, textAlign: "center" },
  down: { transform: [{ scale: 0.95 }] },
});
