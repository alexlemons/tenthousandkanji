import {
  memo,
  ReactElement,
  useContext,
  useMemo,
} from "react";
import {
  List,
  RowComponentProps,
} from 'react-window';
import {
  ResponsiveContext,
  RootContext,
} from "../../context";
import { Cell } from "../cell";
import { CELL_SIZE_REM } from "../../types";
import { ALL_KANJI, hasKanjiData } from "../../characters";
import classes from './index.module.css';

// Used to control scrolling performance.
const ROWS_PER_BLOCK = 12;

type BlockProps = RowComponentProps<{
  blocks: string[][];
  totalColumns: number;
}>

const Block = memo(({
  ariaAttributes,
  blocks,
  index,
  totalColumns,
  style,
}: BlockProps) => {
  const block = blocks[index];
  const { selectedKanji, setSelectedKanji } = useContext(RootContext);  
  return (
    <div
      className={classes.block}
      style={style}
      {...ariaAttributes}
    >
      <div
        className={classes.blockInner}
        style={{ maxWidth: `${totalColumns * CELL_SIZE_REM}rem` }}
      >
        {block.map(kanji => {
          const disabled = !hasKanjiData(kanji);
          const isSelected = selectedKanji === kanji;          
          return (
            <Cell
              active={isSelected}
              disabled={disabled}
              character={kanji}
              key={kanji}
              onClick={isSelected ? undefined : setSelectedKanji}
            />
          );
        })}
      </div>
    </div>
  );
}) as (props: BlockProps) => ReactElement;

export const CellGridContainer = () => {
  const { explanationColumns, rootFontSize, totalColumns } = useContext(ResponsiveContext);
  const gridColumns = totalColumns - explanationColumns;

  // ALL_KANJI split into subset blocks.
  // Blocks rendered by react-window.
  // Each block one react-window row.
  const blocks = useMemo(() => {
    const blockLength = gridColumns * ROWS_PER_BLOCK;
    return ALL_KANJI
      .reduce<string[][]>((acc, character, idx) => {
        const blockIndex = Math.floor(idx/blockLength);

        if(!acc[blockIndex]) {
          acc[blockIndex] = [];
        }
      
        acc[blockIndex].push(character);

        return acc;
      }, []);
  }, [gridColumns]);

  return (
    <div
      className={classes.root}
      style={{ width: `${gridColumns * CELL_SIZE_REM}rem` }}
    >
      <List
        overscanCount={2}
        rowComponent={Block}
        rowCount={blocks.length}
        rowHeight={rootFontSize * CELL_SIZE_REM * ROWS_PER_BLOCK}
        rowProps={{
          blocks,
          totalColumns,
        }}
      />
    </div>
  );
}