// Where src/lib/lastSignIn.ts keeps its value: AsyncStorage on this phone, never sent anywhere.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { parseLastSignIn, serializeLastSignIn, type LastSignIn } from '@/lib/lastSignIn';

const KEY = 'mitimiti.lastSignIn';

export function rememberSignIn(last: LastSignIn): void {
  AsyncStorage.setItem(KEY, serializeLastSignIn(last)).catch(() => {});
}

/** Borrar cuenta: the next person on this phone starts from "Crear cuenta". */
export function forgetSignIn(): void {
  AsyncStorage.removeItem(KEY).catch(() => {});
}

/** Read once when the screen mounts; null until read, and when nothing is stored. */
export function useLastSignIn(): LastSignIn | null {
  const [last, setLast] = useState<LastSignIn | null>(null);
  useEffect(() => {
    let live = true;
    AsyncStorage.getItem(KEY)
      .then((raw) => live && setLast(parseLastSignIn(raw)))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return last;
}
