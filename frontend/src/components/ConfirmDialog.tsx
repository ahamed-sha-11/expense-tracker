// Asks "are you sure?" before something that can't be undone.

import { useState } from "react";
import { Dialog } from "./Dialog";

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  workingLabel: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export function ConfirmDialog({ title, message, confirmLabel, workingLabel, onConfirm, onClose }: ConfirmDialogProps) {
  const [working, setWorking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function handleConfirm() {
    setWorking(true);
    setProblem(null);
    try {
      await onConfirm();
    } catch (error) {
      setWorking(false);
      if (error instanceof Error) {
        setProblem(error.message);
      } else {
        setProblem("That didn't work. Try again.");
      }
    }
  }

  return (
    <Dialog title={title} onClose={onClose}>
      <div className="panel-body">
        <p className="confirm-text">{message}</p>
        {problem !== null && (
          <p className="form-error" role="alert">
            {problem}
          </p>
        )}
        <div className="dialog-actions">
          <button type="button" className="button-quiet" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="button-danger" onClick={handleConfirm} disabled={working}>
            {working ? workingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
