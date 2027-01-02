// The player's phone: a simple handset with a home screen of apps.
// Apps: Friends (calls and requests), Taxi (ride anywhere in Kathmandu for coins), Camera and Gallery.
import { target } from "../tutorial/targets";
import { useEffect, useState } from "react";
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { download, type Photo } from "./photos";
import type { Go } from "./ErrandActions";
import type { FriendName } from "./friends";
import { FriendsApp } from "./FriendsApp";
import { useFriends } from "./FriendsProvider";
import { fare, walkable, type TaxiKey } from "./taxi";

const ink = "#15142c",
  paper = "#fff9ed",
  gold = "#ffc552",
  mint = "#85f8cf";

export type App = "home" | "friends" | "taxi" | "gallery";
/** `metres` is left out when you are outside Kathmandu, where there is no distance to show. */
export type TaxiOption = { key: TaxiKey; name: string; metres?: number };

const icons: Record<"friends" | "taxi" | "camera" | "gallery", React.ReactNode> = {
  friends: (
    <>
      <Rect x={0} y={0} width={48} height={48} rx={12} fill="#3fbf87" />
      <Path d="M8 16Q8 12 12 12H28Q32 12 32 16V32Q32 36 28 36H12Q8 36 8 32Z" fill={paper} />
      <Path d="M33 21L41 16V32L33 27Z" fill={paper} />
      <Circle cx={20} cy={20} r={4.2} fill={ink} />
      <Path d="M12 32Q12 25.5 20 25.5Q28 25.5 28 32Z" fill={ink} />
    </>
  ),
  taxi: (
    <>
      <Rect x={0} y={0} width={48} height={48} rx={12} fill="#ffcf3a" />
      <Path d="M9 30V24L13 15H35L39 24V30Z" fill={ink} />
      <Path d="M15 17H33L36 24H12Z" fill="#9fd8ff" />
      <Rect x={19} y={10} width={10} height={5} rx={1.5} fill={ink} />
      <Circle cx={15} cy={31} r={4} fill="#333" />
      <Circle cx={33} cy={31} r={4} fill="#333" />
      <Path d="M9 26H39" stroke="#ffcf3a" strokeWidth={2} />
    </>
  ),
  camera: (
    <>
      <Rect x={0} y={0} width={48} height={48} rx={12} fill="#3a3a48" />
      <Path
        d="M8 17Q8 14 11 14H16L19 10H29L32 14H37Q40 14 40 17V34Q40 37 37 37H11Q8 37 8 34Z"
        fill="#e8e8ee"
      />
      <Circle cx={24} cy={25} r={8} fill={ink} />
      <Circle cx={24} cy={25} r={4.5} fill="#7b8cff" />
    </>
  ),
  gallery: (
    <>
      <Rect x={0} y={0} width={48} height={48} rx={12} fill={paper} />
      {["#ff6576", gold, mint, "#7b8cff", "#c38bff", "#ff9f43"].map((c, i) => (
        <Path
          key={c}
          d="M24 24L24 9A15 15 0 0 1 37 16.5Z"
          fill={c}
          transform={`rotate(${i * 60} 24 24)`}
        />
      ))}
    </>
  ),
};

/** Live clock for the status bar. */
function useClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 20000);
    return () => clearInterval(t);
  }, []);
  return now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function Phone({
  close,
  coins,
  place,
  taxis,
  book,
  camera,
  photos,
  remove,
  start = "home",
  go,
  call,
}: {
  close: () => void;
  coins: number;
  place: string;
  /** Taxi stops, all in Kathmandu. */
  taxis: TaxiOption[];
  book: (key: TaxiKey, fare: number) => void;
  /** Opens the camera; leave out where a world has none. */
  camera?: () => void;
  photos: Photo[];
  remove: (at: number) => void;
  /** The app to open first. */
  start?: App;
  /** Walk or ride to a friend (Kathmandu only). */
  go?: Go;
  /** Start a video call. */
  call: (who: FriendName) => void;
}) {
  const { width, height } = useWindowDimensions();
  const [app, setApp] = useState<App>(start);
  const { missed } = useFriends().state;
  const [viewing, setViewing] = useState<Photo | undefined>();
  const clock = useClock();
  const w = Math.min(330, width - 24),
    h = Math.min(640, height - 24, w * 2.05);
  const title = { home: "", friends: "Friends", taxi: "Taxi", gallery: "Gallery" }[app];

  const home = (
    <View style={s.home}>
      <Text style={s.place}>{place}</Text>
      <View style={s.grid}>
        {(
          [
            ["friends", "Friends", () => setApp("friends")],
            ["taxi", "Taxi", () => setApp("taxi")],
            ...(camera ? ([["camera", "Camera", camera]] as const) : []),
            ["gallery", "Gallery", () => setApp("gallery")],
          ] as const
        ).map(([icon, label, open]) => (
          <Pressable
            key={icon}
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={open}
            style={({ pressed }) => [s.app, pressed && s.down]}
          >
            <Svg width={58} height={58} viewBox="0 0 48 48">
              {icons[icon]}
            </Svg>
            {icon === "friends" && missed.length > 0 && (
              <View accessibilityLabel={missed.length + " missed calls"} style={s.badge}>
                <Text style={s.badgeText}>{missed.length}</Text>
              </View>
            )}
            <Text style={s.appLabel}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );

  const taxi = (
    <ScrollView contentContainerStyle={{ gap: 8, paddingBottom: 12 }}>
      <Text style={s.hint}>
        {taxis.some((t) => t.metres === undefined)
          ? "Choose a stop in Kathmandu. Every ride is 100 coins."
          : "Choose where to go. Every ride is 100 coins; the bus is cheaper."}
      </Text>
      {taxis.map((t) => {
        const cost = fare(t.metres ?? 0),
          here = t.metres !== undefined && walkable(t.metres),
          short = coins < cost;
        return (
          <Pressable
            key={t.key}
            accessibilityRole="button"
            accessibilityLabel={`${t.name}, ${here ? "you are here" : cost + " coins"}`}
            disabled={here || short}
            onPress={() => book(t.key, cost)}
            style={({ pressed }) => [
              s.ride,
              (here || short) && { opacity: 0.45 },
              pressed && s.down,
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={s.rideName}>{t.name}</Text>
              {t.metres !== undefined && (
                <Text style={s.rideInfo}>
                  {here
                    ? "You are here"
                    : `${(t.metres / 1000).toFixed(1)} km · about ${Math.max(1, Math.round(t.metres / 120))} min`}
                </Text>
              )}
            </View>
            {!here && (
              <Text style={[s.fare, short && { backgroundColor: "#5a3a44" }]}>
                {cost} coins
              </Text>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );

  const gallery = viewing ? (
    <View style={{ flex: 1, gap: 8 }}>
      <Image
        accessibilityLabel={"Photo at " + viewing.place}
        source={{ uri: viewing.uri }}
        resizeMode="contain"
        style={{ flex: 1, borderRadius: 10, backgroundColor: "#000" }}
      />
      <Text style={s.rideInfo}>
        {viewing.place} ·{" "}
        {new Date(viewing.at).toLocaleString([], {
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        })}
      </Text>
      <View style={s.row}>
        {chip("Back", () => setViewing(undefined))}
        {Platform.OS === "web" && chip("Download", () => download(viewing))}
        {chip("Delete", () => {
          remove(viewing.at);
          setViewing(undefined);
        })}
      </View>
    </View>
  ) : photos.length ? (
    <ScrollView contentContainerStyle={s.thumbs}>
      {photos.map((p) => (
        <Pressable
          key={p.at}
          accessibilityRole="button"
          accessibilityLabel={"Open photo at " + p.place}
          onPress={() => setViewing(p)}
          style={({ pressed }) => [pressed && s.down]}
        >
          <Image
            source={{ uri: p.uri }}
            style={{
              width: (w - 60) / 3,
              height: (w - 60) / 3,
              borderRadius: 8,
              backgroundColor: "#000",
            }}
          />
        </Pressable>
      ))}
    </ScrollView>
  ) : (
    <Text style={s.hint}>No photos yet. Open Camera to take one.</Text>
  );

  return (
    <View accessibilityViewIsModal style={s.shade}>
      <Pressable
        accessibilityLabel="Put the phone away"
        style={StyleSheet.absoluteFill}
        onPress={close}
      />
      <View style={[s.body, { width: w, height: h }]}>
        {/* Front camera: a big round lens in the top bezel. */}
        <View style={s.lens}>
          <View style={s.glass}>
            <View style={s.shine} />
          </View>
        </View>
        <View style={s.screen}>
          <View style={s.status}>
            <Text style={s.statusText}>{clock}</Text>
            <Pressable
              ref={target('phone close')}
              accessibilityRole="button"
              accessibilityLabel="Put the phone away"
              onPress={close}
              hitSlop={8}
              style={({ pressed }) => [s.close, pressed && s.down]}
            >
              <Text style={s.closeText}>✕</Text>
            </Pressable>
            <Text style={[s.statusText, { color: gold }]}>
              {coins.toLocaleString()} ◉
            </Text>
          </View>
          {app !== "home" && (
            <View style={s.bar}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Back to home screen"
                onPress={() =>
                  viewing ? setViewing(undefined) : setApp("home")
                }
                hitSlop={10}
              >
                <Text style={s.back}>‹ Back</Text>
              </Pressable>
              <Text style={s.title}>{title}</Text>
              <View style={{ width: 50 }} />
            </View>
          )}
          <View style={{ flex: 1, paddingHorizontal: 12 }}>
            {app === "home" ? (
              home
            ) : app === "friends" ? (
              <FriendsApp coins={coins} go={go} call={call} close={close} />
            ) : app === "taxi" ? (
              taxi
            ) : (
              gallery
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

function chip(label: string, onPress: () => void) {
  return (
    <Pressable
      key={label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [s.chip, pressed && s.down]}
    >
      <Text style={s.chipText}>{label}</Text>
    </Pressable>
  );
}

/** The taxi ride between pressing a destination and arriving: a car crossing the screen and a running meter. */
export function TaxiRide({
  name,
  cost,
  ms,
}: {
  name: string;
  cost: number;
  ms: number;
}) {
  const [t, setT] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const id = setInterval(
      () => setT(Math.min(1, (Date.now() - start) / ms)),
      50,
    );
    return () => clearInterval(id);
  }, [ms]);
  return (
    <View
      accessibilityViewIsModal
      accessibilityLiveRegion="polite"
      style={[s.shade, { backgroundColor: "#0c0b1fdd" }]}
    >
      <View
        style={[
          s.ride,
          { flexDirection: "column", width: 300, gap: 10, paddingVertical: 18 },
        ]}
      >
        <Text style={s.title}>Taxi to {name}</Text>
        <View style={{ width: 260, height: 50, overflow: "hidden" }}>
          <View
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 40,
              height: 3,
              backgroundColor: "#5a5880",
            }}
          />
          <Svg
            width={70}
            height={44}
            viewBox="0 0 48 30"
            style={{ position: "absolute", left: t * 200, top: 0 }}
          >
            <Path d="M2 24V17L7 8H35L42 17L46 19V24Z" fill="#ffcf3a" />
            <Path d="M10 10H33L38 17H6Z" fill="#9fd8ff" />
            <Rect x={17} y={4} width={10} height={4} rx={1} fill={ink} />
            <Circle cx={11} cy={25} r={4.5} fill="#222" />
            <Circle cx={36} cy={25} r={4.5} fill="#222" />
          </Svg>
        </View>
        <Text style={[s.fare, { alignSelf: "center", fontSize: 18 }]}>
          {Math.round(cost * t)} coins
        </Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  shade: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#0c0b1f99",
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    backgroundColor: "#3a2f78",
    borderRadius: 26,
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 22,
    borderWidth: 3,
    borderColor: gold,
    boxShadow: "0px 10px 30px #000a",
  },
  screen: {
    flex: 1,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#24224a",
  },
  status: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 22,
    paddingTop: 12,
    height: 40,
  },
  statusText: { color: paper, fontWeight: "800", fontSize: 13 },
  lens: {
    alignSelf: "center",
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#22222c",
    borderWidth: 2,
    borderColor: "#555566",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  glass: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: "#2b4fa8",
    borderWidth: 1.5,
    borderColor: "#0a0a12",
  },
  shine: {
    position: "absolute",
    top: 1,
    left: 2,
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: "#cfe0ff",
  },
  close: {
    minWidth: 44,
    minHeight: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ffffff1f",
  },
  closeText: { color: paper, fontWeight: "900", fontSize: 15 },
  home: { flex: 1, paddingTop: 18, gap: 18 },
  place: { color: paper, fontSize: 22, fontWeight: "900", textAlign: "center" },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 18,
  },
  app: { alignItems: "center", gap: 5, minWidth: 64, minHeight: 64 },
  appLabel: { color: paper, fontSize: 12, fontWeight: "700" },
  badge: {
    position: "absolute",
    top: -5,
    right: 2,
    minWidth: 21,
    height: 21,
    borderRadius: 11,
    paddingHorizontal: 5,
    backgroundColor: "#ff6576",
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: ink, fontWeight: "900", fontSize: 12 },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  back: { color: gold, fontWeight: "800", fontSize: 15, width: 50 },
  title: { color: paper, fontWeight: "900", fontSize: 17, textAlign: "center" },
  hint: {
    color: "#d8d4f6",
    fontSize: 13,
    textAlign: "center",
    marginVertical: 6,
  },
  ride: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#33306a",
    borderRadius: 14,
    padding: 12,
    minHeight: 56,
  },
  rideName: { color: paper, fontWeight: "800", fontSize: 15 },
  rideInfo: { color: "#c9c4f0", fontSize: 12, textAlign: "center" },
  fare: {
    color: ink,
    backgroundColor: gold,
    fontWeight: "900",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    overflow: "hidden",
  },
  thumbs: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingBottom: 12 },
  row: { flexDirection: "row", gap: 8, justifyContent: "center" },
  chip: {
    backgroundColor: gold,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 44,
    justifyContent: "center",
  },
  chipText: { color: ink, fontWeight: "900" },
  down: { transform: [{ scale: 0.96 }], opacity: 0.85 },
});
