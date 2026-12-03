import { ReactNode, useContext } from "react";
import { TtsContext } from "../../context";
import classes from "./index.module.css";

type TtsProps = {
  children: ReactNode;
  text: string;
}

export const Tts = ({ children, text }: TtsProps) => {
  const { speak } = useContext(TtsContext);
  const handleClick = () => speak(text);

  return (
    <div className={classes.root} onClick={handleClick}>{children}</div>
  );
}