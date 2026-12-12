import type { VoiceDialect } from "../types/kisan";

let currentAudio: HTMLAudioElement | null = null;
let currentAbortController: AbortController | null = null;
let playbackToken = 0;
const ttsCache = new Map<string, string>();

export function stopSpeaking(): void {
  playbackToken += 1;
  if (currentAbortController) {
    currentAbortController.abort();
    currentAbortController = null;
  }
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

function fallbackBrowserSpeak(
  text: string,
  language: VoiceDialect,
  onEnd: () => void
): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang =
      language === "ur" || language === "pa"
        ? "ur-PK"
        : language === "ps"
          ? "ps-AF"
          : "en-US";
    utterance.rate = 0.92;
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export async function speakText(
  text: string,
  language: VoiceDialect,
  callbacks: {
    onLoading?: () => void;
    onPlay?: () => void;
    onEnd: () => void;
  }
): Promise<void> {
  stopSpeaking();
  const token = playbackToken;
  const cleanText = text.trim();
  if (!cleanText) {
    callbacks.onEnd();
    return;
  }

  const cacheKey = `${language}:${cleanText}`;
  let dataUrl = ttsCache.get(cacheKey);

  if (!dataUrl) {
    callbacks.onLoading?.();
    const controller = new AbortController();
    currentAbortController = controller;
    try {
      const apiLang = language === "pa" ? "ur" : language;
      const res = await fetch("/api/crop-doctor/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: cleanText,
          language: apiLang,
          voiceDialect: language,
        }),
        signal: controller.signal,
      });
      if (token !== playbackToken) {
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
        if (token !== playbackToken) {
          return;
        }
        if (data.audioBase64) {
          dataUrl = `data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`;
          if (ttsCache.size >= 20) {
            ttsCache.clear();
          }
          ttsCache.set(cacheKey, dataUrl);
        }
      }
    } catch {
      if (token !== playbackToken) {
        return;
      }
      // Fall back to browser speech synthesis below
    } finally {
      if (currentAbortController === controller) {
        currentAbortController = null;
      }
    }
  }

  if (token !== playbackToken) {
    return;
  }

  if (dataUrl) {
    try {
      const audio = new Audio(dataUrl);
      currentAudio = audio;
      audio.onended = () => {
        if (currentAudio === audio) {
          currentAudio = null;
        }
        if (token === playbackToken) {
          callbacks.onEnd();
        }
      };
      audio.onerror = () => {
        if (currentAudio === audio) {
          currentAudio = null;
        }
        if (token !== playbackToken) {
          return;
        }
        const ok = fallbackBrowserSpeak(cleanText, language, callbacks.onEnd);
        if (ok) {
          callbacks.onPlay?.();
        } else {
          callbacks.onEnd();
        }
      };
      callbacks.onPlay?.();
      await audio.play();
      if (token !== playbackToken) {
        audio.pause();
        if (currentAudio === audio) {
          currentAudio = null;
        }
      }
      return;
    } catch {
      if (currentAudio) {
        currentAudio = null;
      }
      if (token !== playbackToken) {
        return;
      }
      // Fall through to browser speech synthesis
    }
  }

  if (token !== playbackToken) {
    return;
  }

  const ok = fallbackBrowserSpeak(cleanText, language, callbacks.onEnd);
  if (ok) {
    callbacks.onPlay?.();
  } else {
    callbacks.onEnd();
  }
}
