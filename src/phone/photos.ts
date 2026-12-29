// Photos taken with the phone camera: captured from the game view, kept on the device.
import { GLView, type ExpoWebGLRenderingContext } from "expo-gl";
import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";
import { useSaveStore } from "@/src/account/AccountProvider";

const key = "gamepal.photos.v1";
/** Photos are small JPEGs; the gallery keeps the newest dozen so saves stay light. */
export const galleryLimit = 12;
export type Photo = { uri: string; place: string; at: number };

export function readPhotos(raw: string | null): Photo[] {
  try {
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list)
      ? list
          .filter(
            (p) => p && typeof p.uri === "string" && typeof p.at === "number",
          )
          .slice(0, galleryLimit)
      : [];
  } catch {
    return [];
  }
}

/**
 * Grab the frame just drawn. Call right after drawing, in the same frame: on the web
 * the canvas is read before the browser clears it.
 */
export async function capture(
  gl: ExpoWebGLRenderingContext,
): Promise<string | undefined> {
  try {
    if (Platform.OS === "web") {
      const source = (gl as unknown as { canvas: HTMLCanvasElement }).canvas;
      const width = Math.min(720, source.width),
        height = Math.round((source.height * width) / source.width);
      const small = document.createElement("canvas");
      small.width = width;
      small.height = height;
      small.getContext("2d")?.drawImage(source, 0, 0, width, height);
      return small.toDataURL("image/jpeg", 0.8);
    }
    const shot = await GLView.takeSnapshotAsync(gl, {
      format: "jpeg",
      compress: 0.8,
    });
    return typeof shot.uri === "string" ? shot.uri : undefined;
  } catch {
    return undefined;
  }
}

/** Shrink a full-size web photo (a data URL) to the gallery's 720 px JPEG. Native photos pass through. */
export function shrink(uri: string): Promise<string> {
  if (Platform.OS !== "web" || !uri.startsWith("data:"))
    return Promise.resolve(uri);
  return new Promise((done) => {
    const image = new window.Image();
    image.onload = () => {
      const width = Math.min(720, image.width),
        height = Math.round((image.height * width) / image.width);
      const small = document.createElement("canvas");
      small.width = width;
      small.height = height;
      small.getContext("2d")?.drawImage(image, 0, 0, width, height);
      done(small.toDataURL("image/jpeg", 0.8));
    };
    image.onerror = () => done(uri);
    image.src = uri;
  });
}

/** The saved gallery, newest first. */
export function usePhotos() {
  const store = useSaveStore();
  const [photos, setPhotos] = useState<Photo[]>([]);
  useEffect(() => {
    let live = true;
    store
      .getItem(key)
      .then((raw) => live && setPhotos(readPhotos(raw)))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [store]);
  const keep = useCallback(
    (change: (list: Photo[]) => Photo[]) =>
      setPhotos((list) => {
        const next = change(list).slice(0, galleryLimit);
        store.setItem(key, JSON.stringify(next)).catch(() => {});
        return next;
      }),
    [store],
  );
  const add = useCallback(
    (photo: Photo) => keep((list) => [photo, ...list]),
    [keep],
  );
  const remove = useCallback(
    (at: number) => keep((list) => list.filter((p) => p.at !== at)),
    [keep],
  );
  return { photos, add, remove };
}

/** Save a photo to the computer (web only; on phones, use a screenshot for now). */
export function download(photo: Photo) {
  if (Platform.OS !== "web") return false;
  const a = document.createElement("a");
  a.href = photo.uri;
  a.download =
    "gamepal-" +
    new Date(photo.at).toISOString().slice(0, 19).replaceAll(":", "-") +
    ".jpg";
  a.click();
  return true;
}
