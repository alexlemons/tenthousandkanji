import { CSSProperties, KeyboardEvent } from 'react';
import { clsx } from "clsx";
import classes from './index.module.css';

type CharacterCellProps = {
  active?: boolean;
  character: string;
  className?: string;
  disabled?: boolean;
  onClick?: (character: string) => void;
  style?: CSSProperties;
};

export const Cell = ({
  active,
  character,
  className,
  disabled = false,
  onClick,
  style,
}: CharacterCellProps) => {
  const handleClick = (!disabled && !!onClick) ? (() => onClick(character)) : undefined;

  const buttonProps = handleClick
    ? {
        'aria-label': 'select character',
        onClick: handleClick,
        onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => {
          if (e.key === 'Enter') handleClick();
        },
        role: 'button',
        tabIndex: 0,
      }
    : {};

  return (
    <div
      {...buttonProps}
      className={clsx(
        classes.root,
        handleClick && classes.clickable,
        active && classes.active,
        disabled && classes.disabled,
        className,
      )}
      style={style}
    >
      {character}
    </div>
  );
}