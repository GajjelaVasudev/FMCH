import type { HTMLAttributes } from 'react';

export interface IconProps extends HTMLAttributes<HTMLSpanElement> {
  name: string;
  size?: number;
}

export function Icon({ name, size = 20, className = '', style, ...props }: Readonly<IconProps>) {
  return (
    <span
      className={`material-symbols-outlined select-none ${className}`}
      style={{ fontSize: `${size}px`, ...style }}
      aria-hidden="true"
      {...props}
    >
      {name}
    </span>
  );
}
