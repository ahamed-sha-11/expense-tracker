// Settings panel for the Gemini key the assistant uses: add, change model, replace, pause or remove.
// The full key is only ever typed in and sent once; the backend shows it back masked.

import { useId, useState } from "react";
import type { FormEvent } from "react";
import { ApiError } from "../api/client";
import * as api from "../api/endpoints";
import type { LlmCredentialChanges } from "../api/types";
import { useLlmCredentials } from "../data/useLlmCredentials";
import { ConfirmDialog } from "./ConfirmDialog";
import { Panel } from "./Panel";

const DEFAULT_MODEL = "gemini-2.5-flash";
const MIN_KEY_LENGTH = 12;

export function GeminiKeyPanel() {
  const { state, setState } = useLlmCredentials();

  const keyId = useId();
  const modelId = useId();

  const [keyText, setKeyText] = useState("");
  const [modelText, setModelText] = useState("");
  const [replacingKey, setReplacingKey] = useState(false);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmingRemove, setConfirmingRemove] = useState(false);

  // The model box shows the saved model until the user types something else
  let savedModel = DEFAULT_MODEL;
  if (state.status === "saved") {
    savedModel = state.credentials.model;
  }
  const shownModel = modelText === "" ? savedModel : modelText;

  function startWork() {
    setWorking(true);
    setMessage(null);
    setProblem(null);
    setFieldErrors({});
  }

  function showFailure(error: unknown) {
    setWorking(false);
    if (error instanceof ApiError) {
      setProblem(error.message);
      setFieldErrors(error.fieldErrors);
    } else {
      setProblem("That didn't save. Try again.");
    }
  }

  function keyLooksValid(): boolean {
    if (keyText.trim().length < MIN_KEY_LENGTH) {
      setFieldErrors({ api_key: "Paste the whole key. It's at least " + MIN_KEY_LENGTH + " characters." });
      return false;
    }
    return true;
  }

  async function saveNewKey(event: FormEvent) {
    event.preventDefault();
    if (!keyLooksValid()) {
      return;
    }
    startWork();
    try {
      const saved = await api.saveLlmCredentials({ api_key: keyText.trim(), model: shownModel.trim() });
      setState({ status: "saved", credentials: saved });
      setKeyText("");
      setModelText("");
      setWorking(false);
      setMessage("Key saved. The assistant can use it now.");
    } catch (error) {
      showFailure(error);
    }
  }

  async function saveChanges(event: FormEvent) {
    event.preventDefault();
    if (state.status !== "saved") {
      return;
    }

    const changes: LlmCredentialChanges = {};
    if (shownModel.trim() !== state.credentials.model) {
      changes.model = shownModel.trim();
    }
    if (replacingKey) {
      if (!keyLooksValid()) {
        return;
      }
      changes.api_key = keyText.trim();
    }
    if (Object.keys(changes).length === 0) {
      setMessage("Nothing to save.");
      return;
    }

    startWork();
    try {
      const saved = await api.updateLlmCredentials(changes);
      setState({ status: "saved", credentials: saved });
      setKeyText("");
      setModelText("");
      setReplacingKey(false);
      setWorking(false);
      setMessage("Changes saved.");
    } catch (error) {
      showFailure(error);
    }
  }

  async function toggleActive() {
    if (state.status !== "saved") {
      return;
    }
    startWork();
    try {
      const saved = await api.updateLlmCredentials({ is_active: !state.credentials.is_active });
      setState({ status: "saved", credentials: saved });
      setWorking(false);
      if (saved.is_active) {
        setMessage("Assistant turned on.");
      } else {
        setMessage("Assistant paused. Your key stays saved.");
      }
    } catch (error) {
      showFailure(error);
    }
  }

  async function removeKey() {
    await api.deleteLlmCredentials();
    setConfirmingRemove(false);
    setState({ status: "none" });
    setModelText("");
    setReplacingKey(false);
    setMessage("Key removed.");
  }

  const keyField = (
    <div className="field">
      <label className="field-label" htmlFor={keyId}>
        {state.status === "saved" ? "New API key" : "API key"}
      </label>
      <input
        id={keyId}
        type="password"
        autoComplete="off"
        spellCheck={false}
        maxLength={500}
        placeholder="Paste your Gemini API key"
        value={keyText}
        onChange={function (event) {
          setKeyText(event.target.value);
        }}
      />
      {fieldErrors.api_key !== undefined && <p className="field-error">{fieldErrors.api_key}</p>}
    </div>
  );

  const modelField = (
    <div className="field">
      <label className="field-label" htmlFor={modelId}>
        Model
      </label>
      <input
        id={modelId}
        type="text"
        maxLength={100}
        spellCheck={false}
        value={shownModel}
        onChange={function (event) {
          setModelText(event.target.value);
        }}
      />
      {fieldErrors.model !== undefined && <p className="field-error">{fieldErrors.model}</p>}
    </div>
  );

  const feedback = (
    <>
      {problem !== null && (
        <p className="form-error" role="alert">
          {problem}
        </p>
      )}
      {message !== null && problem === null && (
        <p className="notice-text" role="status">
          {message}
        </p>
      )}
    </>
  );

  return (
    <Panel title="Gemini key">
      {state.status === "loading" && <p className="loading">Loading…</p>}

      {state.status === "error" && (
        <p className="empty-state" role="alert">
          {state.message}
        </p>
      )}

      {state.status === "none" && (
        <form className="panel-body" onSubmit={saveNewKey} noValidate>
          <p className="panel-hint">
            The assistant uses your own Gemini key. It's stored encrypted, and only the first and last four characters are
            ever shown again.
          </p>
          {keyField}
          {modelField}
          {feedback}
          <button type="submit" className="button-primary" disabled={working}>
            {working ? "Saving…" : "Save key"}
          </button>
        </form>
      )}

      {state.status === "saved" && (
        <form className="panel-body" onSubmit={saveChanges} noValidate>
          <p className="panel-hint">The assistant uses this key. Only the first and last four characters are shown.</p>
          <div className="key-line figure">
            <span>{state.credentials.masked_key}</span>
            <span className={state.credentials.is_active ? "status-on" : "status-off"}>
              {state.credentials.is_active ? "Active" : "Paused"}
            </span>
          </div>
          {replacingKey && keyField}
          {modelField}
          {feedback}
          <div className="button-row">
            <button type="submit" className="button-primary" disabled={working}>
              {working ? "Saving…" : "Save changes"}
            </button>
            {!replacingKey && (
              <button
                type="button"
                className="button-quiet"
                onClick={function () {
                  setReplacingKey(true);
                  setMessage(null);
                }}
              >
                Replace key
              </button>
            )}
            <button type="button" className="button-quiet" onClick={toggleActive} disabled={working}>
              {state.credentials.is_active ? "Pause assistant" : "Turn on assistant"}
            </button>
            <button
              type="button"
              className="button-quiet"
              onClick={function () {
                setConfirmingRemove(true);
              }}
            >
              Remove key
            </button>
          </div>
        </form>
      )}

      {confirmingRemove && (
        <ConfirmDialog
          title="Remove Gemini key"
          message="Remove your saved Gemini key? The assistant stops working until you add a key again."
          confirmLabel="Remove key"
          workingLabel="Removing…"
          onConfirm={removeKey}
          onClose={function () {
            setConfirmingRemove(false);
          }}
        />
      )}
    </Panel>
  );
}
