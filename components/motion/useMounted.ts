import { useSyncExternalStore } from "react";

const noop = () => () => {};
/** false on the server and during hydration, true once the client has mounted. */
export function useMounted() {
  return useSyncExternalStore(noop, () => true, () => false);
}
