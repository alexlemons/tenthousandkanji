import {
  createContext,
  ReactNode,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from 'react';

/** Speech rate. 1 = normal, 0.1 to 10. */
const SPEECH_RATE = 1;

/** Known good Japanese voices, in order of preference. */
const PREFERRED_VOICE_NAMES = [
  'Google 日本語',       // Chrome
  'Microsoft Nanami',   // Edge (Online Natural)
  'Kyoko',              // Safari / macOS / iOS
  'O-ren',              // macOS
  'Microsoft Ayumi',    // Windows
  'Microsoft Haruka',   // Windows
];

const isJapaneseVoice = (voice: SpeechSynthesisVoice) =>
  voice.lang.replace('_', '-').toLowerCase().startsWith('ja');

const selectVoice = (voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null => {
  const japaneseVoices = voices.filter(isJapaneseVoice);

  for (const name of PREFERRED_VOICE_NAMES) {
    const match = japaneseVoices.find((voice) => voice.name.includes(name));
    if (match) {
      return match;
    }
  }

  return japaneseVoices[0] ?? null;
};

const hasWebSpeech = () =>
  typeof window !== 'undefined'
  && 'speechSynthesis' in window
  && 'SpeechSynthesisUtterance' in window;

/**
 * Wraps `window.speechSynthesis` for a single Japanese voice.
 * Only one instance exists (see `getJapaneseSpeech`).
 */
class JapaneseSpeech {
  private synth: SpeechSynthesis;
  private voice: SpeechSynthesisVoice | null = null;
  /** Keep a reference to the active utterance. Chrome can garbage collect it before `end` fires. */
  private utterance: SpeechSynthesisUtterance | null = null;
  private listeners = new Set<() => void>();

  isSpeaking = false;

  constructor(synth: SpeechSynthesis) {
    this.synth = synth;
    this.loadVoice();
    // Voices load asynchronously in most browsers.
    this.synth.addEventListener('voiceschanged', this.loadVoice);
  }

  get isSupported() {
    return this.voice !== null;
  }

  speak = (text: string) => {
    const trimmed = text.trim();
    if (!this.voice || !trimmed) {
      return;
    }

    // Interrupt any current speech.
    this.synth.cancel();

    const utterance = new SpeechSynthesisUtterance(trimmed);
    utterance.voice = this.voice;
    utterance.lang = this.voice.lang;
    utterance.rate = SPEECH_RATE;

    const handleDone = () => {
      // Ignore events from utterances that were interrupted by a newer one.
      if (this.utterance === utterance) {
        this.utterance = null;
        this.setIsSpeaking(false);
      }
    };
    utterance.addEventListener('end', handleDone);
    utterance.addEventListener('error', handleDone);

    this.utterance = utterance;
    this.setIsSpeaking(true);
    this.synth.speak(utterance);
  };

  cancel = () => {
    this.utterance = null;
    this.synth.cancel();
    this.setIsSpeaking(false);
  };

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private loadVoice = () => {
    const voice = selectVoice(this.synth.getVoices());
    if (voice !== this.voice) {
      this.voice = voice;
      this.emit();
    }
  };

  private setIsSpeaking(isSpeaking: boolean) {
    if (isSpeaking !== this.isSpeaking) {
      this.isSpeaking = isSpeaking;
      this.emit();
    }
  }

  private emit() {
    this.listeners.forEach((listener) => listener());
  }
}

/** `undefined` = not created yet, `null` = Web Speech API not available. */
let instance: JapaneseSpeech | null | undefined;

const getJapaneseSpeech = (): JapaneseSpeech | null => {
  if (instance === undefined) {
    instance = hasWebSpeech() ? new JapaneseSpeech(window.speechSynthesis) : null;
  }
  return instance;
};

const noopUnsubscribe = () => {};
const subscribe = (listener: () => void) =>
  getJapaneseSpeech()?.subscribe(listener) ?? noopUnsubscribe;
const getIsSupported = () => getJapaneseSpeech()?.isSupported ?? false;
const getIsSpeaking = () => getJapaneseSpeech()?.isSpeaking ?? false;
const speak = (text: string) => getJapaneseSpeech()?.speak(text);
const cancel = () => getJapaneseSpeech()?.cancel();

type TtsContext = {
  /** `true` when the Web Speech API is available AND a Japanese voice is loaded. */
  isSupported: boolean;
  /** `true` while speech is playing. */
  isSpeaking: boolean;
  /** Speak Japanese text. Interrupts any current speech. */
  speak: (text: string) => void;
  /** Stop any current speech. */
  cancel: () => void;
};

export const TtsContext = createContext<TtsContext>({
  isSupported: false,
  isSpeaking: false,
  speak: () => {},
  cancel: () => {},
});

type TtsProvider = {
  children: ReactNode;
};

export const TtsProvider = ({
  children,
}: TtsProvider) => {
  const isSupported = useSyncExternalStore(subscribe, getIsSupported, () => false);
  const isSpeaking = useSyncExternalStore(subscribe, getIsSpeaking, () => false);

  // Stop speech when the provider unmounts.
  useEffect(() => cancel, []);

  const value = useMemo<TtsContext>(() => ({
    isSupported,
    isSpeaking,
    speak,
    cancel,
  }), [isSupported, isSpeaking]);

  return (
    <TtsContext.Provider value={value}>
      {children}
    </TtsContext.Provider>
  );
};
