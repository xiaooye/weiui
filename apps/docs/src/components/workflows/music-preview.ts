import {
  createActionDispatcher,
  createCatalog,
  createDataStore,
  expandTree,
  type GenDocumentInput,
  type Instance,
  type JsonObject,
  readBinding,
  validateDocument,
  walkInstances,
} from "@weiui/genui";

export type Language = "en" | "zh";
export type Scenario =
  "ready" | "loading" | "empty" | "error" | "revoked" | "offline" | "progress" | "complete";
export type Outcome = "success" | "failed" | "unknown";
export type CommandState = "idle" | "pending" | "success" | "failed" | "unknown" | "cancelled";

export type Track = {
  id: string;
  title: string;
  zhTitle: string;
  artist: string;
  durationMs: number | null;
  saved: boolean;
  artwork: string;
};

export type MusicSnapshot = {
  tracks: Track[];
  player: {
    currentId: string | null;
    status: "paused" | "loading" | "playing";
    positionMs: number;
    durationMs: number | null;
  };
  scenario: Scenario;
  command: CommandState;
  operationId: string | null;
  dispatchCount: number;
  rejectedCollection: boolean;
  lateResultIgnored: boolean;
};

const library: readonly [Track, ...Track[]] = [
  {
    id: "t7",
    title: "Reed Bank",
    zhTitle: "苇岸",
    artist: "Northline",
    durationMs: null,
    saved: true,
    artwork: "reed",
  },
  {
    id: "t9",
    title: "Night crossing",
    zhTitle: "夜航",
    artist: "Northline",
    durationMs: 212000,
    saved: true,
    artwork: "night",
  },
  {
    id: "t12",
    title: "Blue hour",
    zhTitle: "蓝调时刻",
    artist: "Sol Terrace",
    durationMs: 185000,
    saved: true,
    artwork: "blue",
  },
];

const initial = (): MusicSnapshot => ({
  tracks: library.map((track) => ({ ...track })),
  player: { currentId: "t7", status: "paused", positionMs: 12000, durationMs: null },
  scenario: "ready",
  command: "idle",
  operationId: null,
  dispatchCount: 0,
  rejectedCollection: false,
  lateResultIgnored: false,
});

export function trackTitle(track: Track, language: Language) {
  return language === "zh" ? track.zhTitle : track.title;
}

export function formatTime(milliseconds: number | null) {
  if (milliseconds === null) return "–:––";
  const seconds = Math.floor(milliseconds / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function canRead(scenario: Scenario) {
  return scenario === "ready" || scenario === "progress" || scenario === "complete";
}

export function keepConfirmation(language: Language) {
  return {
    title: language === "zh" ? "移出收藏？" : "Remove from saved tracks?",
    description:
      language === "zh"
        ? "三处入口共用这项操作，只修改本例的虚构收藏。"
        : "All three locations share this action. It only changes the fictional library in this example.",
    approveLabel: language === "zh" ? "确认移出" : "Remove",
    denyLabel: language === "zh" ? "取消" : "Cancel",
  };
}

/** This stricter host check rejects missing and duplicate IDs before accepting an interactive list. */
function stableCollection(tracks: readonly Track[]) {
  const ids = tracks.map((track) => track.id);
  return (
    ids.every((id) => typeof id === "string" && id.trim() !== "") &&
    new Set(ids).size === ids.length
  );
}

const trackRepeat = { in: "/tracks", key: "/id" };
const keepBinding = {
  disabled: { op: "not", args: [{ ref: "0/saved" }] },
};
const keepAction = {
  press: { action: "keep.remove", params: { trackId: { ref: "0/id" } } },
};

/**
 * The authored 1.1 document supplies the collection and player bindings. The workflow uses
 * its expanded instances for the queue, selected track, and all three action entry points.
 * The React composition owns the appearance, while GenUI owns relative values and row identity.
 */
function musicDocument(language: Language, data: MusicSnapshot): GenDocumentInput {
  return {
    version: "1.1",
    root: "music",
    locale: language,
    data,
    nodes: [
      {
        id: "music",
        component: "Stack",
        children: ["queue-row", "player-current", "player-status", "keep-feature", "keep-mini"],
      },
      {
        id: "queue-row",
        component: "Stack",
        each: trackRepeat,
        children: ["row-id", "row-title", "row-zh-title", "keep-row"],
      },
      { id: "row-id", component: "Text", bind: { children: "0/id" } },
      { id: "row-title", component: "Text", bind: { children: "0/title" } },
      { id: "row-zh-title", component: "Text", bind: { children: "0/zhTitle" } },
      {
        id: "keep-row",
        component: "Button",
        props: { disabled: true },
        bind: keepBinding,
        on: keepAction,
        children: keepConfirmation(language).approveLabel,
      },
      { id: "player-current", component: "Text", bind: { children: "/player/currentId" } },
      { id: "player-status", component: "Text", bind: { children: "/player/status" } },
      ...["keep-feature", "keep-mini"].map((id) => ({
        id,
        component: "Button",
        each: trackRepeat,
        when: { op: "eq", args: [{ ref: "0/id" }, { ref: "/player/currentId" }] },
        props: { disabled: true },
        bind: keepBinding,
        on: keepAction,
        children: keepConfirmation(language).approveLabel,
      })),
    ],
  };
}

/** A single fictional snapshot and one simulated dispatcher, owned by this documentation example. */
export function createMusicPreview(language: Language) {
  const store = createDataStore(initial());
  const state = () => store.get() as MusicSnapshot;
  const update = (patch: Partial<MusicSnapshot>) => store.setBase({ ...state(), ...patch });
  let epoch = 0;
  let operation = 0;
  let playbackTimer: ReturnType<typeof setTimeout> | undefined;
  const operationTimers = new Set<ReturnType<typeof setTimeout>>();
  let nextOutcome: Outcome = "success";
  let unknownTrack: string | undefined;

  const allowed = () => canRead(get().scenario);
  const busy = () => get().command === "pending" || get().command === "unknown";

  const catalog = createCatalog({
    components: ["Stack", "Text", "Button"],
    actions: {
      "keep.remove": {
        destructive: true,
        params: {
          type: "object",
          required: ["trackId"],
          additionalProperties: false,
          properties: { trackId: { type: "string", minLength: 1 } },
        },
        confirm: keepConfirmation(language),
      },
    },
  });

  const checked = validateDocument(musicDocument(language, state()), catalog, { mode: "strict" });
  if (!checked.ok || !checked.tree || checked.errors.length)
    throw new Error(
      `Invalid fictional music document: ${checked.errors.map((e) => e.path).join(", ")}`,
    );
  const tree = checked.tree;
  let resolvedData: JsonObject | undefined;
  let resolvedSnapshot: MusicSnapshot = state();
  const actions = new Map<string, Instance>();

  // useSyncExternalStore requires the same snapshot until the store changes. Re-expand on a
  // new data object so row scopes follow stable keys, including after reorder or removal.
  function get(): MusicSnapshot {
    const data = store.get();
    if (data === resolvedData) return resolvedSnapshot;
    const host = state();
    const env = { data, locale: language };
    const root = expandTree(tree, catalog, env).root;
    actions.clear();
    const tracks: Track[] = [];
    const byId = new Map(host.tracks.map((track) => [track.id, track]));
    const textOf = (node: Instance | undefined, id: string) =>
      node?.children.find((child) => child.node.id === id)?.resolved.text;
    for (const row of root?.children ?? []) {
      if (row.node.id !== "queue-row") continue;
      const id = textOf(row, "row-id");
      const title = textOf(row, "row-title");
      const zhTitle = textOf(row, "row-zh-title");
      const track = id === undefined ? undefined : byId.get(id);
      const keep = row.children.find((child) => child.node.id === "keep-row");
      if (!track || title === undefined || zhTitle === undefined || !keep) continue;
      tracks.push({ ...track, title, zhTitle, saved: keep.resolved.props.disabled === false });
    }
    if (root) {
      for (const instance of walkInstances(root)) {
        if (instance.node.on.press?.action !== "keep.remove" || instance.resolved.props.disabled)
          continue;
        const id = readBinding("0/id", instance.scope, env, catalog).value;
        if (typeof id === "string") actions.set(`${instance.node.id}:${id}`, instance);
      }
    }
    const current = textOf(root, "player-current");
    const status = textOf(root, "player-status");
    resolvedSnapshot = {
      ...host,
      tracks,
      player: {
        ...host.player,
        currentId:
          current !== undefined && tracks.some((track) => track.id === current) ? current : null,
        status: status === "playing" || status === "loading" ? status : "paused",
      },
    };
    resolvedData = data;
    return resolvedSnapshot;
  }

  function removeSaved(trackId: string) {
    update({
      tracks: get().tracks.map((track) =>
        track.id === trackId ? { ...track, saved: false } : track,
      ),
      command: "success",
    });
  }

  const dispatcher = createActionDispatcher({
    catalog,
    handlers: {
      "keep.remove": (params: JsonObject) => {
        const trackId = String(params.trackId);
        // Approval can arrive after a permissions or collection change; check the current snapshot.
        if (
          !allowed() ||
          busy() ||
          !get().tracks.some((track) => track.id === trackId && track.saved)
        )
          return;
        const acceptedAt = epoch;
        const selectedOutcome = nextOutcome;
        unknownTrack = undefined;
        update({
          command: "pending",
          operationId: `op-${++operation}`,
          dispatchCount: get().dispatchCount + 1,
        });
        const timer = setTimeout(() => {
          operationTimers.delete(timer);
          if (acceptedAt !== epoch || !allowed()) {
            update({ lateResultIgnored: true });
            return;
          }
          if (selectedOutcome === "success") removeSaved(trackId);
          else if (selectedOutcome === "failed") update({ command: "failed" });
          else {
            unknownTrack = trackId;
            update({ command: "unknown" });
          }
        }, 850);
        operationTimers.add(timer);
      },
    },
  });

  function deny() {
    const request = dispatcher.getState().request;
    if (request?.status !== "pending") return;
    dispatcher.deny(request.id);
    update({ command: "cancelled" });
  }

  function invalidate() {
    epoch += 1;
    clearTimeout(playbackTimer);
    playbackTimer = undefined;
    unknownTrack = undefined;
    deny();
  }

  function cancelWork() {
    invalidate();
    for (const timer of operationTimers) clearTimeout(timer);
    operationTimers.clear();
  }

  function select(trackId: string | null, tracks?: Track[]) {
    const track = (tracks ?? get().tracks).find((item) => item.id === trackId);
    clearTimeout(playbackTimer);
    playbackTimer = undefined;
    update({
      ...(tracks ? { tracks } : {}),
      player: {
        currentId: track?.id ?? null,
        status: "paused",
        positionMs: 0,
        durationMs: track?.durationMs ?? null,
      },
    });
  }

  function changeScenario(scenario: Scenario) {
    // A simulated response may still arrive after the host invalidates this snapshot.
    // Its epoch is checked before applying any data, including after reconnect.
    invalidate();
    const prior = get();
    const next = initial();
    const visible = canRead(scenario);
    store.setBase({
      ...next,
      scenario,
      dispatchCount: prior.dispatchCount,
      tracks: visible ? next.tracks : [],
      player: visible
        ? next.player
        : { currentId: null, status: "paused", positionMs: 0, durationMs: null },
    });
  }

  return {
    get,
    subscribe: store.subscribe,
    dispatcher,
    setOutcome(outcome: Outcome) {
      nextOutcome = outcome;
    },
    requestKeep(source: string, trackId: string) {
      if (!allowed() || busy()) return;
      const instance = actions.get(`${source}:${trackId}`);
      if (instance)
        dispatcher.dispatch(instance.node, "press", store.get(), {
          scope: instance.scope,
          locale: language,
        });
    },
    deny,
    resolveUnknown() {
      if (!allowed() || get().command !== "unknown" || unknownTrack === undefined) return;
      // In a real host this would query the original operation ID, never issue keep.remove again.
      removeSaved(unknownTrack);
      unknownTrack = undefined;
    },
    chooseTrack(trackId: string) {
      if (allowed() && get().tracks.some((track) => track.id === trackId)) select(trackId);
    },
    togglePlayback() {
      const { player } = get();
      if (!allowed() || player.currentId === null) return;
      clearTimeout(playbackTimer);
      playbackTimer = undefined;
      if (player.status !== "paused") {
        update({ player: { ...player, status: "paused" } });
        return;
      }
      const acceptedAt = epoch;
      const trackId = player.currentId;
      update({ player: { ...player, status: "loading" } });
      playbackTimer = setTimeout(() => {
        playbackTimer = undefined;
        const current = get().player;
        if (
          acceptedAt !== epoch ||
          !allowed() ||
          current.currentId !== trackId ||
          current.status !== "loading"
        )
          return;
        update({ player: { ...current, status: "playing" } });
      }, 500);
    },
    seek(positionMs: number) {
      const player = get().player;
      if (!allowed() || player.durationMs === null) return;
      update({
        player: { ...player, positionMs: Math.min(player.durationMs, Math.max(0, positionMs)) },
      });
    },
    move(trackId: string, offset: -1 | 1) {
      if (!allowed()) return;
      const tracks = [...get().tracks];
      const index = tracks.findIndex((track) => track.id === trackId);
      const destination = index + offset;
      if (index < 0 || destination < 0 || destination >= tracks.length) return;
      const [track] = tracks.splice(index, 1);
      if (track === undefined) return;
      tracks.splice(destination, 0, track);
      if (stableCollection(tracks)) update({ tracks, rejectedCollection: false });
    },
    remove(trackId: string) {
      if (!allowed() || busy()) return;
      const before = get();
      const prev = before.tracks;
      const index = prev.findIndex((track) => track.id === trackId);
      if (index < 0) return;
      const tracks = prev.filter((track) => track.id !== trackId);
      if (!stableCollection(tracks)) return;
      if (before.player.currentId === trackId)
        select(tracks[Math.min(index, tracks.length - 1)]?.id ?? null, tracks);
      else update({ tracks });
    },
    proposeMissingKey() {
      if (!allowed()) return;
      const invalid = [...get().tracks, { ...library[0], id: "" }];
      if (!stableCollection(invalid)) update({ rejectedCollection: true });
    },
    scenario: changeScenario,
    refresh() {
      if (!allowed()) return;
      changeScenario("loading");
      const acceptedAt = epoch;
      const timer = setTimeout(() => {
        operationTimers.delete(timer);
        if (acceptedAt !== epoch) update({ lateResultIgnored: true });
        else changeScenario("ready");
      }, 1200);
      operationTimers.add(timer);
    },
    reset() {
      cancelWork();
      operation = 0;
      store.setBase(initial());
    },
    dispose: cancelWork,
  };
}

export type MusicPreview = ReturnType<typeof createMusicPreview>;
