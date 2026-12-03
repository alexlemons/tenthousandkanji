import { useContext } from 'react';
import { Cell } from '../cell';
import { RootContext } from '../../context';
import classes from './index.module.css';

export const HomeButton = () => {
  const { selectedKanji, setSelectedKanji } = useContext(RootContext);
  return (
    <Cell
      character="ホーム"
      className={classes.root}
      onClick={() => setSelectedKanji(null)}
    />
  );
}