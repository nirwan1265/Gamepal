// Camera mode: the game view with every button hidden except the camera's own.
import { useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Photo } from "./photos";

export function PhotoMode({
  shoot,
  flip,
  selfie,
  close,
  last,
  flash,
}: {
  shoot: () => void;
  flip: () => void;
  selfie: boolean;
  close: () => void;
  last?: Photo;
  flash: number;
}) {
  const inset = useSafeAreaInsets();
  const [white, setWhite] = useState(false);
  useEffect(() => {
    if (!flash) return;
    setWhite(true);
    const t = setTimeout(() => setWhite(false), 140);
    return () => clearTimeout(t);
  }, [flash]);
  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      {white && (
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: "#ffffffcc" }]}
        />
      )}
      <View
        pointerEvents="box-none"
        style={[
          s.top,
          {
            top: inset.top + 12,
            left: inset.left + 12,
            right: inset.right + 12,
          },
        ]}
      >
        {pill("Close camera", "✕", close)}
        <Text style={s.tag}>
          {selfie ? "Selfie · drag to frame" : "Drag to frame your shot"}
        </Text>
        {pill(
          selfie ? "Back camera" : "Selfie camera",
          selfie ? "↺ Back" : "↺ Selfie",
          flip,
        )}
      </View>
      <View
        pointerEvents="box-none"
        style={[s.bottom, { bottom: inset.bottom + 18 }]}
      >
        <View style={s.thumb}>
          {last && (
            <Image
              accessibilityLabel="Last photo"
              source={{ uri: last.uri }}
              style={s.thumbImage}
            />
          )}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Take photo"
          onPress={shoot}
          style={({ pressed }) => [
            s.shutter,
            pressed && { transform: [{ scale: 0.92 }] },
          ]}
        >
          <View style={s.shutterInner} />
        </Pressable>
        <View style={s.thumb} />
      </View>
    </View>
  );
}

function pill(label: string, text: string, onPress: () => void) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [s.pill, pressed && { opacity: 0.8 }]}
    >
      <Text style={s.pillText}>{text}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  top: {
    position: "absolute",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  tag: {
    color: "#fff",
    fontWeight: "800",
    backgroundColor: "#0008",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    overflow: "hidden",
  },
  pill: {
    backgroundColor: "#000a",
    borderRadius: 22,
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  pillText: { color: "#fff", fontWeight: "900", fontSize: 15 },
  bottom: {
    position: "absolute",
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 40,
  },
  shutter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 5,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0004",
  },
  shutterInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#fff",
  },
  thumb: { width: 52, height: 52, borderRadius: 10, overflow: "hidden" },
  thumbImage: {
    width: 52,
    height: 52,
    borderWidth: 2,
    borderColor: "#fff",
    borderRadius: 10,
  },
});
