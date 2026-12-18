import {
  type EnvironmentFact,
  type EnvironmentFacts,
  readEnvironment,
  serverEnvironment,
  subscribeEnvironment,
} from "@weiui/core/environment";
import { useCallback, useSyncExternalStore } from "react";

/**
 * A fact of the environment (`@weiui/core/environment`), kept current: the server's value on the
 * server and in the render that hydrates, the page's from then on, so the two renders agree.
 */
export function useEnvironment<Fact extends EnvironmentFact>(fact: Fact): EnvironmentFacts[Fact] {
  const subscribe = useCallback(
    (onChange: () => void) => subscribeEnvironment(fact, onChange),
    [fact],
  );
  return useSyncExternalStore(
    subscribe,
    () => readEnvironment(fact),
    () => serverEnvironment[fact],
  );
}
