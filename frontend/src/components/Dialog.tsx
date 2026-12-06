// A centred dialog over a dimmed page. Escape or clicking outside closes it,
// Tab stays inside it, and focus goes back to whatever opened it.

import { useEffect, useId, useRef } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { CloseIcon } from "./Icons";

interface DialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Dialog({ title, onClose, children }: DialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(function () {
    const opener = document.activeElement as HTMLElement | null;

    // Focus the first text box if there is one, otherwise the first button
    const dialog = dialogRef.current;
    if (dialog !== null) {
      const firstInput = dialog.querySelector<HTMLElement>("input:not([disabled])");
      const firstFocusable = dialog.querySelector<HTMLElement>(FOCUSABLE);
      if (firstInput !== null) {
        firstInput.focus();
      } else if (firstFocusable !== null) {
        firstFocusable.focus();
      }
    }

    return function () {
      if (opener !== null && document.body.contains(opener)) {
        opener.focus();
      }
    };
  }, []);

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }

    if (event.key !== "Tab" || dialogRef.current === null) {
      return;
    }

    // Wrap Tab from the last control to the first, and Shift+Tab the other way
    const focusable = dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE);
    if (focusable.length === 0) {
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div
      className="overlay"
      onMouseDown={function (event) {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="panel dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        ref={dialogRef}
        onKeyDown={handleKeyDown}
      >
        <div className="panel-head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="icon-button" aria-label="Close" onClick={onClose}>
            <CloseIcon className="icon-small" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
