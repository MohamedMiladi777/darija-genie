"use client"

import { FormEvent, useCallback, useEffect, useRef, useState } from "react"
import { preconnect } from "react-dom"
import Image from "next/image"

import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { Label } from "@workspace/ui/components/label"
import { Textarea } from "@workspace/ui/components/textarea"
import {
  clearLocalProfileAndRestaurantChat,
  loadRestaurantChatSnapshot,
  saveRestaurantChatSnapshot,
} from "@/lib/local-retention"
import { useStoredPreference } from "@/components/preference-selector"

import {
  LoaderIcon,
  MicIcon,
  RefreshIcon,
  SendIcon,
  TranslateIcon,
} from "@/components/icons"

/** The round "S" beside the server's messages. */
function ServerAvatar(): React.JSX.Element {
  return (
    <Avatar className="after:hidden">
      <AvatarFallback className="bg-sidebar font-[family-name:var(--font-inter)] text-xs font-bold text-sidebar-foreground">
        S
      </AvatarFallback>
    </Avatar>
  )
}

type SlotState = Record<string, unknown>
type HistoryEntry =
  | { assistant: { utterance: string; slots: SlotState } }
  | { user: { utterance: string } }

type Message = {
  id: number
  sender: "assistant" | "user"
  text: string
  translation?: string
  timestamp: Date
}

type ChatReply = { assistant: string; translation: string; slots: SlotState }
type AsrReply = {
  transcript: string
  audioUri: string
  durationSeconds: number | null
  processingTime: number | null
}
type RecordingState = "idle" | "requesting" | "recording" | "transcribing"

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

async function requestReply(
  history: HistoryEntry[],
  onAssistantText?: (text: string) => void
): Promise<ChatReply> {
  const response = await fetch("/api/geniechat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/x-ndjson, application/json",
    },
    body: JSON.stringify({ history, stream: true }),
  })

  if (!response.ok) {
    const payload: unknown = await response.json().catch(() => null)
    throw new Error(
      isRecord(payload) && typeof payload.error === "string"
        ? payload.error
        : "Unable to reach GenieChat."
    )
  }

  const parseReplyPayload = (payload: unknown): ChatReply => {
    if (!isRecord(payload) || typeof payload.assistant !== "string") {
      throw new Error("GenieChat returned an invalid response.")
    }
    return {
      assistant: payload.assistant,
      translation:
        typeof payload.translation === "string" ? payload.translation : "",
      slots: isRecord(payload.slots) ? payload.slots : {},
    }
  }

  if (response.headers.get("content-type")?.includes("application/json")) {
    const reply = parseReplyPayload(await response.json().catch(() => null))
    onAssistantText?.(reply.assistant)
    return reply
  }

  const reader = response.body?.getReader()
  if (!reader) throw new Error("GenieChat returned an empty stream.")

  const decoder = new TextDecoder()
  let buffer = ""
  let streamedAssistant = ""
  const streamState: { reply?: ChatReply } = {}

  const processLine = (line: string) => {
    if (!line.trim()) return

    let event: unknown
    try {
      event = JSON.parse(line)
    } catch {
      throw new Error("GenieChat returned an invalid stream event.")
    }
    if (!isRecord(event) || typeof event.type !== "string") {
      throw new Error("GenieChat returned an invalid stream event.")
    }

    if (event.type === "delta" && typeof event.text === "string") {
      streamedAssistant += event.text
      onAssistantText?.(streamedAssistant)
      return
    }
    if (event.type === "replace" && typeof event.text === "string") {
      streamedAssistant = event.text
      onAssistantText?.(streamedAssistant)
      return
    }
    if (event.type === "error" && typeof event.error === "string") {
      throw new Error(event.error)
    }
    if (event.type === "done") {
      streamState.reply = parseReplyPayload(event.reply)
    }
  }

  try {
    while (true) {
      const { done, value } = await reader.read()
      buffer += decoder.decode(value, { stream: !done })
      const lines = buffer.split("\n")
      buffer = lines.pop() ?? ""
      for (const line of lines) processLine(line)
      if (done) break
    }
    if (buffer.trim()) processLine(buffer)
  } finally {
    reader.releaseLock()
  }

  if (!streamState.reply) {
    throw new Error("GenieChat ended before completing its reply.")
  }
  onAssistantText?.(streamState.reply.assistant)
  return streamState.reply
}

async function transcribeAudio(file: File): Promise<AsrReply> {
  const formData = new FormData()
  formData.append("file", file)

  const response = await fetch("/api/geniechat/transcribe", {
    method: "POST",
    body: formData,
  })
  const payload: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(
      isRecord(payload) && typeof payload.error === "string"
        ? payload.error
        : "Unable to transcribe your recording."
    )
  }

  if (
    !isRecord(payload) ||
    typeof payload.transcript !== "string" ||
    typeof payload.audioUri !== "string"
  ) {
    throw new Error("Transcription service returned an invalid response.")
  }

  return {
    transcript: payload.transcript,
    audioUri: payload.audioUri,
    durationSeconds:
      typeof payload.durationSeconds === "number"
        ? payload.durationSeconds
        : null,
    processingTime:
      typeof payload.processingTime === "number"
        ? payload.processingTime
        : null,
  }
}

function ScenarioCard({ scenario }: { scenario: string }): React.JSX.Element {
  const shopping = scenario.startsWith("shopping")

  return (
    <Card className="gap-0 overflow-hidden rounded-[14px] bg-card py-0 shadow-none ring-border md:rounded-2xl">
      <div className="relative h-[140px] w-full md:h-44">
        <Image
          src={
            shopping
              ? "/assets/scenarios/shopping.jpg"
              : "/assets/genie-chat/restaurant.jpg"
          }
          alt=""
          fill
          priority
          sizes="(min-width: 768px) 672px, 100vw"
          className="object-cover"
        />
      </div>
      <div className="flex min-h-16 flex-col justify-center border-t border-border px-3 py-2 font-[family-name:var(--font-inter)]">
        <h2 className="text-sm leading-5 font-medium text-foreground">
          {shopping ? "Shopping Scenario" : "Restaurant Scenario"}
        </h2>
        <p className="pt-0.5 text-xs leading-4 text-muted-foreground">
          {shopping
            ? "Practice shopping and conversing in a Moroccan souk"
            : "Practice ordering and conversing at a restaurant"}
        </p>
      </div>
    </Card>
  )
}

function MessageBubble({ message }: { message: Message }): React.JSX.Element {
  const [showTranslation, setShowTranslation] = useState(false)
  const fontSize = useStoredPreference("darija-genie:font-size", "medium")
  const messageSize =
    fontSize === "large"
      ? "text-xl leading-9"
      : fontSize === "small"
        ? "text-base leading-7"
        : "text-lg leading-8"
  const assistant = message.sender === "assistant"
  const time = message.timestamp.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  })

  return (
    <article
      className={`flex items-end gap-2.5 ${assistant ? "" : "justify-end"}`}
    >
      {assistant ? <ServerAvatar /> : null}
      <div
        className={`max-w-[85%] min-w-0 font-[family-name:var(--font-inter)] sm:max-w-[75%] ${assistant ? "" : "text-right"}`}
      >
        {/* Full-strength muted colour: at 70% this 10px label fell to 3.2:1
            on the light background, below the 4.5:1 minimum. */}
        <p className="px-1 text-[10px] leading-[15px] text-muted-foreground">
          {assistant ? "Server" : "You"}
        </p>
        <div
          className={`mt-1.5 px-4 py-2.5 shadow-xs ${
            assistant
              ? "rounded-t-2xl rounded-br-2xl rounded-bl-sm border border-border bg-card text-foreground"
              : "rounded-t-2xl rounded-br-sm rounded-bl-2xl bg-primary text-primary-foreground"
          }`}
        >
          <p
            className={`text-left font-[family-name:var(--font-simplified-arabic)] break-words ${messageSize}`}
            dir="auto"
          >
            {message.text}
          </p>
        </div>
        {assistant ? (
          <div className="px-1 pt-2">
            <Button
              type="button"
              variant="link"
              aria-expanded={showTranslation}
              onClick={() => setShowTranslation((visible) => !visible)}
              className="h-auto gap-1.5 p-0 font-[family-name:var(--font-inter)] text-xs text-link underline-offset-2"
            >
              <TranslateIcon aria-hidden="true" className="size-3.5" />
              {showTranslation ? "Hide translation" : "Translate"}
            </Button>
            {showTranslation ? (
              <p
                className="mt-2 rounded-xl border border-border bg-muted px-3 py-2 font-[family-name:var(--font-inter)] text-sm leading-6 text-foreground"
                dir="ltr"
              >
                {message.translation || "Translation unavailable."}
              </p>
            ) : null}
          </div>
        ) : null}
        {/* Full strength for the same reason as the sender label above. */}
        <p className="px-1 pt-1.5 text-[10px] leading-[15px] text-muted-foreground">
          {time}
        </p>
      </div>
    </article>
  )
}

export default function GenieChatDialogue({
  scenario,
}: {
  scenario: string
}): React.JSX.Element {
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [streamingText, setStreamingText] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [recordingState, setRecordingState] = useState<RecordingState>("idle")
  const [recordingError, setRecordingError] = useState<string | null>(null)
  const [recordingSeconds, setRecordingSeconds] = useState(0)
  const nextId = useRef(0)
  const endRef = useRef<HTMLDivElement>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const recordedChunksRef = useRef<Blob[]>([])
  const holdActiveRef = useRef(false)
  const recordingStartedAtRef = useRef<number | null>(null)
  const chatSessionIdRef = useRef<string | null>(null)

  const chatDisabled = loading || history.length === 0
  const persistRestaurantChat = scenario.startsWith("restaurant")

  // Warm the TLS connection to Vochai while the page loads, so the first
  // voice note doesn't pay the handshake cost (~0.1–0.3 s).
  useEffect(() => {
    preconnect("https://aui-transcription-api.fly.dev")
  }, [])

  const recordingActive =
    recordingState === "recording" || recordingState === "requesting"
  const transcriptionPending = recordingState === "transcribing"

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
  }, [])

  const resetRecorder = useCallback(() => {
    mediaRecorderRef.current = null
    recordedChunksRef.current = []
    holdActiveRef.current = false
    stopStream()
  }, [stopStream])

  const stopRecording = useCallback(() => {
    holdActiveRef.current = false

    if (recordingState === "requesting") {
      setRecordingState("idle")
      return
    }

    const recorder = mediaRecorderRef.current
    if (!recorder || recorder.state === "inactive") return
    setRecordingState("transcribing")
    recorder.stop()
  }, [recordingState])

  // Live counter while the mic button is held, so short taps are visible.
  useEffect(() => {
    if (recordingState !== "recording") return
    const timer = window.setInterval(() => {
      setRecordingSeconds((seconds) =>
        recordingStartedAtRef.current
          ? Math.floor((Date.now() - recordingStartedAtRef.current) / 1000)
          : seconds + 1
      )
    }, 500)
    return () => window.clearInterval(timer)
  }, [recordingState])

  const startRecording = useCallback(async () => {
    const asrSupportedInBrowser =
      typeof window !== "undefined" &&
      "MediaRecorder" in window &&
      Boolean(navigator.mediaDevices?.getUserMedia)

    if (!asrSupportedInBrowser) {
      setRecordingError("Voice input is not supported in this browser.")
      return
    }

    if (transcriptionPending || recordingActive) {
      return
    }

    holdActiveRef.current = true
    setRecordingError(null)
    setRecordingState("requesting")

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          // Vochai gets the cleanest input when the browser hands over the
          // raw signal: Chrome's AGC (autoGainControl) pumps gain up and
          // down mid-sentence on weak laptop mics, and noiseSuppression/
          // echoCancellation mangle speech — all three hurt ASR accuracy.
          // Mono channel keeps the file size and pipeline simple.
          channelCount: 1,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      })

      if (!holdActiveRef.current) {
        stream.getTracks().forEach((track) => track.stop())
        setRecordingState("idle")
        return
      }

      streamRef.current = stream
      recordedChunksRef.current = []

      const preferredTypes = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
      ]
      const mimeType = preferredTypes.find((candidate) =>
        MediaRecorder.isTypeSupported(candidate)
      )
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream)

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data)
        }
      }

      recorder.onstop = () => {
        void (async () => {
          const blob = new Blob(recordedChunksRef.current, {
            type: recorder.mimeType || "audio/webm",
          })

          resetRecorder()

          const recordingSeconds =
            recordingStartedAtRef.current !== null
              ? (Date.now() - recordingStartedAtRef.current) / 1000
              : 0
          recordingStartedAtRef.current = null

          if (blob.size === 0) {
            setRecordingError("No audio was captured. Please try again.")
            setRecordingState("idle")
            return
          }

          // Clips under ~0.8s are usually accidental taps and produce
          // unreliable transcripts — surface a clear hint instead.
          if (recordingSeconds < 0.8) {
            setRecordingError(
              "Recording too short to transcribe. Hold the button while you speak your whole sentence."
            )
            setRecordingState("idle")
            return
          }

          try {
            const extension = recorder.mimeType.includes("mp4") ? "m4a" : "webm"
            const file = new File([blob], `geniechat-voice.${extension}`, {
              type: blob.type,
            })
            const result = await transcribeAudio(file)
            const transcript = result.transcript.trim()

            if (!transcript) {
              setRecordingError(
                "No speech was detected. Hold the button and speak clearly."
              )
            } else {
              setInput((current) =>
                current.trim()
                  ? `${current.replace(/\s+$/u, "")} ${transcript}`
                  : transcript
              )
            }
          } catch (caught) {
            setRecordingError(
              caught instanceof Error
                ? caught.message
                : "Unable to transcribe your recording."
            )
          } finally {
            setRecordingState("idle")
          }
        })()
      }

      recorder.onerror = () => {
        resetRecorder()
        setRecordingState("idle")
        setRecordingError("Recording failed. Please try again.")
      }

      mediaRecorderRef.current = recorder
      recordingStartedAtRef.current = Date.now()
      setRecordingSeconds(0)
      recorder.start()
      setRecordingState("recording")
    } catch (caught) {
      resetRecorder()
      setRecordingState("idle")
      setRecordingError(
        caught instanceof Error ? caught.message : "Microphone access failed."
      )
    }
  }, [recordingActive, resetRecorder, transcriptionPending])

  const createMessage = useCallback(
    (
      sender: Message["sender"],
      text: string,
      translation?: string
    ): Message => ({
      id: nextId.current++,
      sender,
      text,
      translation,
      timestamp: new Date(),
    }),
    []
  )

  const initialize = useCallback(async () => {
    chatSessionIdRef.current = null
    setLoading(true)
    setStreamingText("")
    setError(null)
    setHistory([])
    setMessages([])
    const assistantMessage = createMessage("assistant", "")

    try {
      const reply = await requestReply([], (text) => {
        setStreamingText(text)
        setMessages((current) => {
          const updatedMessage = { ...assistantMessage, text }
          const existing = current.some(
            (message) => message.id === assistantMessage.id
          )
          return existing
            ? current.map((message) =>
                message.id === assistantMessage.id ? updatedMessage : message
              )
            : [...current, updatedMessage]
        })
      })
      setHistory([
        { assistant: { utterance: reply.assistant, slots: reply.slots } },
      ])
      setMessages((current) => {
        const completedMessage = {
          ...assistantMessage,
          text: reply.assistant,
          translation: reply.translation,
        }
        const existing = current.some(
          (message) => message.id === assistantMessage.id
        )
        return existing
          ? current.map((message) =>
              message.id === assistantMessage.id ? completedMessage : message
            )
          : [...current, completedMessage]
      })
    } catch (caught) {
      setMessages((current) =>
        current.filter((message) => message.id !== assistantMessage.id)
      )
      setError(
        caught instanceof Error ? caught.message : "Unable to start GenieChat."
      )
    } finally {
      setStreamingText("")
      setLoading(false)
    }
  }, [createMessage])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (persistRestaurantChat) {
        const snapshot = loadRestaurantChatSnapshot()
        if (snapshot && snapshot.scenario === scenario) {
          chatSessionIdRef.current = snapshot.sessionId
          nextId.current = snapshot.nextId + 1
          setHistory(snapshot.history)
          setMessages(
            snapshot.messages.map((message) => ({
              id: message.id,
              sender: message.sender,
              text: message.text,
              translation: message.translation,
              timestamp: new Date(message.timestamp),
            }))
          )
          setLoading(false)
          return
        }
      }
      void initialize()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [initialize, persistRestaurantChat, scenario])

  useEffect(() => {
    if (!persistRestaurantChat || loading || history.length === 0) return

    const timer = window.setTimeout(() => {
      const sessionId = saveRestaurantChatSnapshot({
        scenario,
        sessionId: chatSessionIdRef.current ?? undefined,
        history,
        messages,
        nextId: nextId.current,
      })
      chatSessionIdRef.current = sessionId
    }, 120)

    return () => window.clearTimeout(timer)
  }, [history, loading, messages, persistRestaurantChat, scenario])

  useEffect(() => {
    endRef.current?.scrollIntoView({
      behavior: loading ? "auto" : "smooth",
      block: "nearest",
    })
  }, [messages, loading])

  useEffect(() => {
    return () => {
      const recorder = mediaRecorderRef.current
      if (recorder && recorder.state !== "inactive") {
        recorder.onstop = null
        recorder.onerror = null
        recorder.ondataavailable = null
        recorder.stop()
      }
      resetRecorder()
    }
  }, [resetRecorder])

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = input.trim()
    if (!text || loading || history.length === 0) return

    const previousHistory = history
    const userTurn: HistoryEntry = { user: { utterance: text } }
    const userMessage = createMessage("user", text)
    const assistantMessage = createMessage("assistant", "")
    let nextHistory = [...history, userTurn]
    if (nextHistory.length > 120) {
      nextHistory = nextHistory.slice(-120)
    }

    setInput("")
    setStreamingText("")
    setError(null)
    setLoading(true)
    setHistory(nextHistory)
    setMessages((current) => [...current, userMessage])

    try {
      const reply = await requestReply(nextHistory, (streamedText) => {
        setStreamingText(streamedText)
        setMessages((current) => {
          const streamedMessage = { ...assistantMessage, text: streamedText }
          const existing = current.some(
            (message) => message.id === assistantMessage.id
          )
          return existing
            ? current.map((message) =>
                message.id === assistantMessage.id ? streamedMessage : message
              )
            : [...current, streamedMessage]
        })
      })
      const assistantTurn: HistoryEntry = {
        assistant: { utterance: reply.assistant, slots: reply.slots },
      }
      setHistory((current) => [...current, assistantTurn])
      setMessages((current) => {
        const completedMessage = {
          ...assistantMessage,
          text: reply.assistant,
          translation: reply.translation,
        }
        const existing = current.some(
          (message) => message.id === assistantMessage.id
        )
        return existing
          ? current.map((message) =>
              message.id === assistantMessage.id ? completedMessage : message
            )
          : [...current, completedMessage]
      })
    } catch (caught) {
      setHistory(previousHistory)
      setMessages((current) =>
        current.filter(
          (message) =>
            message.id !== userMessage.id && message.id !== assistantMessage.id
        )
      )
      setError(
        caught instanceof Error ? caught.message : "Unable to retrieve a reply."
      )
    } finally {
      setStreamingText("")
      setLoading(false)
    }
  }

  return (
    <>
      <div
        className="min-h-0 flex-1 overflow-y-auto bg-background px-4 py-5"
        aria-live="polite"
      >
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
          <ScenarioCard scenario={scenario} />
          {messages.map((message) => (
            <MessageBubble key={message.id} message={message} />
          ))}
          {loading && !streamingText ? (
            <div className="flex items-center gap-2.5 text-muted-foreground">
              <ServerAvatar />
              <span className="flex items-center gap-2 rounded-2xl border border-border bg-card px-4 py-3 text-xs">
                <LoaderIcon className="size-4 animate-spin" /> Genie is thinking
              </span>
            </div>
          ) : null}
          {error ? (
            <Alert
              variant="danger"
              className="flex items-center justify-between gap-3 rounded-xl px-3 py-2"
            >
              <AlertDescription className="text-xs">{error}</AlertDescription>
              {history.length === 0 ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => void initialize()}
                  className="shrink-0"
                >
                  <RefreshIcon className="size-3.5" /> Retry
                </Button>
              ) : null}
            </Alert>
          ) : null}
          <div ref={endRef} />
        </div>
      </div>

      <footer className="shrink-0 border-t border-border bg-card px-4 py-3">
        <form
          onSubmit={sendMessage}
          className="mx-auto flex w-full max-w-2xl items-end gap-2"
        >
          <Label htmlFor="geniechat-message" className="sr-only">
            Message GenieChat
          </Label>
          <Textarea
            id="geniechat-message"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault()
                event.currentTarget.form?.requestSubmit()
              }
            }}
            placeholder="Write your response..."
            rows={1}
            disabled={loading || history.length === 0}
            className="max-h-32 min-h-12 flex-1 bg-background py-2.5 font-[family-name:var(--font-simplified-arabic)] leading-7 text-foreground disabled:opacity-60 md:text-base"
          />
          <Button
            type="button"
            size="icon"
            aria-label={
              recordingActive
                ? "Release to stop recording"
                : "Hold to record voice"
            }
            disabled={transcriptionPending}
            onPointerDown={(event) => {
              event.preventDefault()
              event.currentTarget.setPointerCapture(event.pointerId)
              void startRecording()
            }}
            onPointerUp={(event) => {
              if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                event.currentTarget.releasePointerCapture(event.pointerId)
              }
              stopRecording()
            }}
            onPointerCancel={stopRecording}
            onKeyDown={(event) => {
              if (
                (event.key === "Enter" || event.key === " ") &&
                !event.repeat
              ) {
                event.preventDefault()
                void startRecording()
              }
            }}
            onKeyUp={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault()
                stopRecording()
              }
            }}
            className={`size-10 rounded-xl border border-border p-0 text-primary hover:bg-muted ${
              recordingState === "recording"
                ? "text-destructive-foreground border-destructive bg-destructive hover:bg-destructive/90"
                : "bg-card"
            }`}
          >
            {transcriptionPending ? (
              <LoaderIcon className="size-4 animate-spin" />
            ) : (
              <MicIcon className="size-4" />
            )}
          </Button>
          <Button
            type="submit"
            size="icon"
            aria-label="Send message"
            disabled={
              chatDisabled ||
              recordingActive ||
              transcriptionPending ||
              !input.trim()
            }
            className="size-10 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {loading ? (
              <LoaderIcon className="size-4 animate-spin" />
            ) : (
              <SendIcon className="size-4" />
            )}
          </Button>
        </form>
        <div className="mx-auto mt-2 w-full max-w-2xl px-1">
          {recordingState === "requesting" ? (
            <p className="font-[family-name:var(--font-inter)] text-xs text-muted-foreground">
              Waiting for microphone permission...
            </p>
          ) : recordingState === "recording" ? (
            <p className="font-[family-name:var(--font-inter)] text-xs text-danger-foreground">
              Recording ({recordingSeconds}s)... hold while you speak, release
              to transcribe.
            </p>
          ) : transcriptionPending ? (
            <p className="font-[family-name:var(--font-inter)] text-xs text-muted-foreground">
              Transcribing your Darija audio...
            </p>
          ) : (
            <p className="font-[family-name:var(--font-inter)] text-xs text-muted-foreground">
              Hold the mic button to record, then release to transcribe.
            </p>
          )}
          {recordingError ? (
            <Alert variant="danger" className="mt-2 rounded-xl px-3 py-2">
              <AlertDescription className="font-[family-name:var(--font-inter)] text-xs">
                {recordingError}
              </AlertDescription>
            </Alert>
          ) : null}
          {persistRestaurantChat && history.length > 0 ? (
            <div className="mt-2 flex justify-end">
              <Button
                type="button"
                variant="link"
                onClick={() => {
                  clearLocalProfileAndRestaurantChat()
                  chatSessionIdRef.current = null
                  void initialize()
                }}
                className="h-auto p-0 font-[family-name:var(--font-inter)] text-xs font-normal text-muted-foreground underline decoration-dotted underline-offset-2 hover:text-foreground"
              >
                Clear local profile + chat
              </Button>
            </div>
          ) : null}
        </div>
      </footer>
    </>
  )
}
