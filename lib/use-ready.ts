import { useSyncExternalStore } from "react";

const noSubscription = () => () => {};

/**
 * False until React has taken over the server-rendered page. Before that, forms
 * look usable, but anything typed or submitted can get lost.
 */
export function useReady() {
  return useSyncExternalStore(noSubscription, () => true, () => false);
}
