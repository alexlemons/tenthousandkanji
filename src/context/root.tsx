import {
  createContext,
  ReactNode,
  useEffect,
  useState,
} from 'react';
import { useSearchParams } from 'react-router';
import { loadKanjiData } from '../characters';
import { Kanji } from '../schemas/kanji.schema';
import type { Result } from '../types';

const SP_KEY_SELECTED = 's';

type RootContext = {
  selectedKanji: string | null,
  setSelectedKanji: (c: string | null) => void; 
  // The result of the load of the selected kanji. null when no kanji is selected and during the load.
  selectedKanjiResult: Result<Kanji> | null;
};

export const RootContext = createContext<RootContext>({
  selectedKanji: null,
  setSelectedKanji: () => null,
  selectedKanjiResult: null,
});

type RootContextProvider = {
  children: ReactNode;
};

export const RootContextProvider = ({
  children,
}: RootContextProvider) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedKanji = searchParams.get(SP_KEY_SELECTED) || null;
  const setSelectedKanji = (character: string | null) => {
    setSearchParams(prev => {
      if (character) {
        prev.set(SP_KEY_SELECTED, character);
      } else {
        prev.delete(SP_KEY_SELECTED);
      }
      return prev;
    });
  }
  const [selectedKanjiResult, setSelectedKanjiResult] = useState<Result<Kanji> | null>(null);

  useEffect(() => {
    setSelectedKanjiResult(null);

    if (!selectedKanji) {
      return;
    }

    const abortController = new AbortController();

    loadKanjiData(selectedKanji, abortController.signal).then((result) => {
      // An aborted load is for a kanji that is no longer selected.
      if (abortController.signal.aborted) {
        return;
      }

      if (!result.success) {
        console.error(result.error);
      }

      setSelectedKanjiResult(result);
    });

    return () => abortController.abort();
  }, [selectedKanji]);

  const value = {
    selectedKanji,
    setSelectedKanji,
    selectedKanjiResult,
  };

  return (
    <RootContext.Provider value={value}>
      {children}
    </RootContext.Provider>
  );
}