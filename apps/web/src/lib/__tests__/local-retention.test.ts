import { describe, it, expect, vi, beforeEach } from "vitest"

const store = new Map<string, string>()
const localStorageMock = {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => {
    store.set(key, value)
  },
  removeItem: (key: string) => {
    store.delete(key)
  },
  clear: () => store.clear(),
  get length() {
    return store.size
  },
  key: (_i: number) => null,
}
vi.stubGlobal("localStorage", localStorageMock)
vi.stubGlobal("crypto", { randomUUID: () => "test-uuid-1234" })

const dispatchSpy = vi.fn()
vi.stubGlobal("dispatchEvent", dispatchSpy)

import {
  saveProfileSnapshotFromLocalPreferences,
  loadProfileSnapshot,
  saveRestaurantChatSnapshot,
  loadRestaurantChatSnapshot,
  saveQuizProgressSnapshot,
  loadQuizProgressSnapshot,
  clearQuizProgressSnapshot,
  getQuizProgressStorageKey,
  clearRestaurantChatSnapshot,
  clearLocalProfileAndRestaurantChat,
  PROFILE_STORAGE_KEY,
  RESTAURANT_CHAT_STORAGE_KEY,
  QUIZ_PROGRESS_PREFIX,
} from "@/lib/local-retention"

beforeEach(() => {
  store.clear()
  dispatchSpy.mockClear()
})

describe("saveProfileSnapshotFromLocalPreferences", () => {
  it("reads script/interaction/fontSize from localStorage and saves a profile snapshot", () => {
    store.set("darija-genie:text-script", "arabic")
    store.set("darija-genie:interaction-modes", "voice")
    store.set("darija-genie:font-size", "large")

    saveProfileSnapshotFromLocalPreferences()

    const raw = store.get(PROFILE_STORAGE_KEY)
    expect(raw).toBeDefined()
    const parsed = JSON.parse(raw!)
    expect(parsed.version).toBe(1)
    expect(parsed.preferences.script).toBe("arabic")
    expect(parsed.preferences.interactionModes).toBe("voice")
    expect(parsed.preferences.fontSize).toBe("large")
    expect(parsed.updatedAt).toBeTruthy()
  })
})

describe("loadProfileSnapshot", () => {
  it("returns null for empty storage", () => {
    expect(loadProfileSnapshot()).toBeNull()
  })

  it("returns null for corrupt JSON", () => {
    store.set(PROFILE_STORAGE_KEY, "not-json{{{")
    expect(loadProfileSnapshot()).toBeNull()
  })

  it("returns valid snapshot after save", () => {
    store.set("darija-genie:text-script", "latin")
    store.set("darija-genie:interaction-modes", "text")
    store.set("darija-genie:font-size", "medium")
    saveProfileSnapshotFromLocalPreferences()

    const snapshot = loadProfileSnapshot()
    expect(snapshot).not.toBeNull()
    expect(snapshot!.version).toBe(1)
    expect(snapshot!.preferences.script).toBe("latin")
    expect(snapshot!.preferences.interactionModes).toBe("text")
    expect(snapshot!.preferences.fontSize).toBe("medium")
  })
})

describe("saveRestaurantChatSnapshot", () => {
  it("returns a session ID and persists data", () => {
    const sessionId = saveRestaurantChatSnapshot({
      scenario: "restaurant-1",
      history: [
        { assistant: { utterance: "mrhba", slots: {} } },
        { user: { utterance: "salam" } },
      ],
      messages: [
        {
          id: 1,
          sender: "assistant",
          text: "mrhba",
          timestamp: new Date("2024-01-01T00:00:00Z"),
        },
        {
          id: 2,
          sender: "user",
          text: "salam",
          timestamp: new Date("2024-01-01T00:00:01Z"),
        },
      ],
      nextId: 3,
    })

    expect(sessionId).toBe("test-uuid-1234")
    expect(store.has(RESTAURANT_CHAT_STORAGE_KEY)).toBe(true)
  })
})

describe("loadRestaurantChatSnapshot", () => {
  it("returns null for empty storage", () => {
    expect(loadRestaurantChatSnapshot()).toBeNull()
  })

  it("returns null for corrupt JSON", () => {
    store.set(RESTAURANT_CHAT_STORAGE_KEY, "{bad json")
    expect(loadRestaurantChatSnapshot()).toBeNull()
  })

  it("returns null for data with version !== 1", () => {
    store.set(
      RESTAURANT_CHAT_STORAGE_KEY,
      JSON.stringify({
        version: 2,
        scenario: "restaurant-1",
        sessionId: "abc",
        updatedAt: "2024-01-01T00:00:00Z",
        history: [{ assistant: { utterance: "hi", slots: {} } }],
        messages: [
          { id: 1, sender: "assistant", text: "hi", timestamp: "2024-01-01T00:00:00Z" },
        ],
        nextId: 2,
      })
    )
    expect(loadRestaurantChatSnapshot()).toBeNull()
  })

  it("roundtrips save then load", () => {
    saveRestaurantChatSnapshot({
      scenario: "restaurant-1",
      sessionId: "my-session",
      history: [
        { assistant: { utterance: "mrhba", slots: { dish: "tajine" } } },
        { user: { utterance: "bghit tajine" } },
      ],
      messages: [
        {
          id: 1,
          sender: "assistant",
          text: "mrhba",
          timestamp: new Date("2024-01-01T00:00:00Z"),
        },
        {
          id: 2,
          sender: "user",
          text: "bghit tajine",
          timestamp: new Date("2024-01-01T00:00:01Z"),
        },
      ],
      nextId: 3,
    })

    const snapshot = loadRestaurantChatSnapshot()
    expect(snapshot).not.toBeNull()
    expect(snapshot!.version).toBe(1)
    expect(snapshot!.scenario).toBe("restaurant-1")
    expect(snapshot!.sessionId).toBe("my-session")
    expect(snapshot!.history).toHaveLength(2)
    expect(snapshot!.messages).toHaveLength(2)
    expect(snapshot!.nextId).toBe(3)
  })
})

describe("quiz progress", () => {
  it("roundtrips saveQuizProgressSnapshot / loadQuizProgressSnapshot", () => {
    const state = { currentQuestion: 3, score: 5 }
    saveQuizProgressSnapshot("restaurant-1", state)

    const snapshot = loadQuizProgressSnapshot("restaurant-1")
    expect(snapshot).not.toBeNull()
    expect(snapshot!.version).toBe(1)
    expect(snapshot!.scenario).toBe("restaurant-1")
    expect(snapshot!.state).toEqual(state)
  })

  it("loadQuizProgressSnapshot returns null for wrong scenario", () => {
    saveQuizProgressSnapshot("restaurant-1", { q: 1 })
    expect(loadQuizProgressSnapshot("shopping-1")).toBeNull()
  })

  it("clearQuizProgressSnapshot removes the entry", () => {
    saveQuizProgressSnapshot("restaurant-1", { q: 1 })
    expect(loadQuizProgressSnapshot("restaurant-1")).not.toBeNull()

    clearQuizProgressSnapshot("restaurant-1")
    expect(loadQuizProgressSnapshot("restaurant-1")).toBeNull()
  })
})

describe("clearRestaurantChatSnapshot", () => {
  it("removes the restaurant chat entry", () => {
    saveRestaurantChatSnapshot({
      scenario: "restaurant-1",
      history: [{ user: { utterance: "salam" } }],
      messages: [
        {
          id: 1,
          sender: "user",
          text: "salam",
          timestamp: new Date("2024-01-01T00:00:00Z"),
        },
      ],
      nextId: 2,
    })
    expect(store.has(RESTAURANT_CHAT_STORAGE_KEY)).toBe(true)

    clearRestaurantChatSnapshot()
    expect(store.has(RESTAURANT_CHAT_STORAGE_KEY)).toBe(false)
  })
})

describe("clearLocalProfileAndRestaurantChat", () => {
  it("removes both profile and restaurant chat entries", () => {
    saveProfileSnapshotFromLocalPreferences()
    saveRestaurantChatSnapshot({
      scenario: "restaurant-1",
      history: [{ user: { utterance: "salam" } }],
      messages: [
        {
          id: 1,
          sender: "user",
          text: "salam",
          timestamp: new Date("2024-01-01T00:00:00Z"),
        },
      ],
      nextId: 2,
    })
    expect(store.has(PROFILE_STORAGE_KEY)).toBe(true)
    expect(store.has(RESTAURANT_CHAT_STORAGE_KEY)).toBe(true)

    clearLocalProfileAndRestaurantChat()
    expect(store.has(PROFILE_STORAGE_KEY)).toBe(false)
    expect(store.has(RESTAURANT_CHAT_STORAGE_KEY)).toBe(false)
  })
})

describe("getQuizProgressStorageKey", () => {
  it("returns correct key format", () => {
    expect(getQuizProgressStorageKey("restaurant-1")).toBe(
      `${QUIZ_PROGRESS_PREFIX}restaurant-1`
    )
    expect(getQuizProgressStorageKey("shopping-2")).toBe(
      `${QUIZ_PROGRESS_PREFIX}shopping-2`
    )
  })
})
