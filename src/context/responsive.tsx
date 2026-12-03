import {
  createContext,
  ReactNode,
  useEffect,
  useState,
} from 'react';
import { useDebounceCallback } from 'usehooks-ts';
import { CELL_SIZE_REM } from '../types';

const DEFAULT_ROOT_FONT_SIZE = 14;
const MAX_TOTAL_COLUMNS = 40;
const EXPLANATION_COLUMNS = 10;

type ResponsiveContext = {
  /** The number of cells that fit the window width exactly */
  totalColumns: number;
  /** The width of the explanation container in cells */
  explanationColumns: number;
  rootFontSize: number;
};

const getResponsiveContext = (): ResponsiveContext => {
  // Calculate max number of cells that can fit in window width at DEFAULT_ROOT_FONT_SIZE.
  // Or return MAX_ROW_LENGTH for larger window sizes.
  const totalColumns = Math.min(Math.floor(window.innerWidth / (DEFAULT_ROOT_FONT_SIZE * CELL_SIZE_REM)), MAX_TOTAL_COLUMNS);

  return {
    totalColumns,
    explanationColumns: EXPLANATION_COLUMNS,
    // Calculate Root Font Size that fits this row length to fit window width EXACTLY.
    rootFontSize: window.innerWidth / (totalColumns * CELL_SIZE_REM),
  };
} 

export const ResponsiveContext = createContext<ResponsiveContext>({
  totalColumns: 0,
  explanationColumns: EXPLANATION_COLUMNS,
  rootFontSize: DEFAULT_ROOT_FONT_SIZE,
});

type ResponsiveProvider = {
  children: ReactNode;
};

export const ResponsiveProvider = ({
  children
}: ResponsiveProvider) => {
  const [responsiveContext, setResponsiveContext] = useState(getResponsiveContext);

  const handleResize = () => {
    requestAnimationFrame(() => {
      setResponsiveContext(getResponsiveContext());
    });
  }

  const debouncedHandleResize = useDebounceCallback(handleResize, 500);

  useEffect(() => {
    window.addEventListener('resize', debouncedHandleResize);
    debouncedHandleResize();
  
    return () => {
      window.removeEventListener('resize', debouncedHandleResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    (document.querySelector(':root') as HTMLElement).style.fontSize = `${responsiveContext.rootFontSize}px`;
  }, [responsiveContext]);

  return (
    <ResponsiveContext.Provider value={responsiveContext}>
      {children}
    </ResponsiveContext.Provider>
  );
}