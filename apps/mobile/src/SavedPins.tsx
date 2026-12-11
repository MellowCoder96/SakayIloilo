import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Modal, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Bookmark, MapPin, Star } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { isUserMapPin, maxPinTextLength, maxUserPins, userPinsStorageKey, userPinTypes, type PinCoordinates, type UserMapPin } from "./data/map-pins";
import { Action, Choice, palette, ui } from "./ui";

export type PinDraft = PinCoordinates & { id?: string };
export const pinIcons = { place: MapPin, favorite: Star, bookmark: Bookmark };
type PinsState = {
  pins: UserMapPin[];
  ready: boolean;
  busy: boolean;
  error: string;
  save: (pin: UserMapPin, editing: boolean) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
};
const PinsContext = createContext<PinsState | null>(null);

export function useSavedPins() {
  const state = useContext(PinsContext);
  if (!state) throw Error("A saved pins provider is required for map pins.");
  return state;
}

export function SavedPinsProvider({ children, onLoaded }: { children: ReactNode; onLoaded?: () => void }) {
  const [pins, setPins] = useState<UserMapPin[]>([]);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const writing = useRef(false);
  const currentPins = useRef(pins);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const raw = await AsyncStorage.getItem(userPinsStorageKey);
        if (!mounted) return;
        const stored: unknown = raw === null ? [] : JSON.parse(raw);
        if (!Array.isArray(stored)) throw Error("Saved pins must be a list.");
        const ids = new Set<string>();
        const valid = stored.filter((pin) => {
          if (!isUserMapPin(pin) || ids.has(pin.id)) return false;
          ids.add(pin.id);
          return true;
        }).slice(0, maxUserPins);
        currentPins.current = valid;
        setPins(valid);
        setReady(true);
        if (valid.length !== stored.length) setError("Some saved pins could not be loaded.");
      } catch {
        if (mounted) setError("Saved pins are unavailable. Reopen Sakay Iloilo to try again.");
      } finally {
        if (mounted) onLoaded?.();
      }
    })();
    return () => { mounted = false; };
  }, [onLoaded]);

  async function persist(next: UserMapPin[]) {
    if (!ready || writing.current) return false;
    writing.current = true;
    setBusy(true);
    try {
      await AsyncStorage.setItem(userPinsStorageKey, JSON.stringify(next));
      currentPins.current = next;
      setPins(next);
      setError("");
      return true;
    } catch {
      setError("Saved pins could not be updated. Try again.");
      return false;
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }

  function save(pin: UserMapPin, editing: boolean) {
    const previous = currentPins.current;
    if (!isUserMapPin(pin) || !pin.text.trim() ||
      (editing ? !previous.some((item) => item.id === pin.id) : previous.length >= maxUserPins)) {
      setError("The pin could not be saved. Check the note and the 50-pin limit.");
      return Promise.resolve(false);
    }
    return persist(editing ? previous.map((item) => item.id === pin.id ? pin : item) : [...previous, pin]);
  }

  function remove(id: string) {
    return persist(currentPins.current.filter((pin) => pin.id !== id));
  }

  return <PinsContext.Provider value={{ pins, ready, busy, error, save, remove }}>{children}</PinsContext.Provider>;
}

export function PinEditor({ draft, onClose }: { draft: PinDraft; onClose: () => void }) {
  const { pins, busy, error, save, remove } = useSavedPins();
  const existing = pins.find((pin) => pin.id === draft.id);
  const [type, setType] = useState<UserMapPin["type"]>(existing?.type ?? "place");
  const [text, setText] = useState(existing?.text ?? "");

  async function savePin() {
    const id = draft.id ?? `pin-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    if (await save({ ...draft, id, type, text: text.trim() }, Boolean(draft.id))) onClose();
  }

  async function removePin() {
    if (draft.id && await remove(draft.id)) onClose();
  }

  return <Modal animationType="slide" onRequestClose={() => { if (!busy) onClose(); }}>
    <SafeAreaView style={ui.page} accessibilityViewIsModal>
      <ScrollView contentContainerStyle={ui.stack} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={ui.title}>{draft.id ? "Edit map pin" : "Add a map pin"}</Text>
        <View style={ui.wrap}>
          {userPinTypes.map((item) => <Choice key={item.id} label={item.label} selected={type === item.id} onPress={() => setType(item.id)} />)}
        </View>
        <TextInput accessibilityLabel="Pin note" placeholder="Add a short note" placeholderTextColor={palette.muted}
          maxLength={maxPinTextLength} editable={!busy} value={text} onChangeText={setText} style={styles.note} />
        <Text style={ui.muted}>{text.length} / {maxPinTextLength} characters</Text>
        {error && <Text accessibilityRole="alert" style={{ color: palette.danger }}>{error}</Text>}
        <Action label={busy ? "Saving…" : draft.id ? "Save changes" : "Save pin"} onPress={() => { void savePin(); }} disabled={busy || !text.trim()} />
        {draft.id && <Action secondary label="Remove pin" onPress={() => { void removePin(); }} disabled={busy} />}
        <Action secondary label="Cancel" onPress={onClose} disabled={busy} />
      </ScrollView>
    </SafeAreaView>
  </Modal>;
}

const styles = StyleSheet.create({
  note: { minHeight: 51, borderWidth: 1, borderColor: palette.line, borderRadius: 15, paddingHorizontal: 13, backgroundColor: palette.surface, color: palette.ink, fontSize: 16 },
});
