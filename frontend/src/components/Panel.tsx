// A bordered box with a title strip, the building block of every screen.

import type { ReactNode } from "react";

interface PanelProps {
  title: string;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function Panel({ title, aside, className, children }: PanelProps) {
  let fullClassName = "panel";
  if (className !== undefined) {
    fullClassName = fullClassName + " " + className;
  }

  return (
    <section className={fullClassName} aria-label={title}>
      <div className="panel-head">
        <h2>{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}
