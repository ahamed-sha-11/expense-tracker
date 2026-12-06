// Assistant: chat with the LLM about your money, through POST /llm/chat.
// The conversation lives only on this screen; it isn't saved anywhere.

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import * as api from "../api/endpoints";
import { Panel } from "../components/Panel";
import { useLlmCredentials } from "../data/useLlmCredentials";

interface ChatMessage {
  id: number;
  from: "me" | "assistant" | "failed";
  text: string;
}

const SUGGESTIONS = [
  "Where did most of my money go this month?",
  "What did I spend yesterday?",
  "Compare this month with last month",
];

const MAX_PROMPT_LENGTH = 500;
const ASSISTANT_FAILED_MESSAGE = "The assistant didn't answer. Please try again later.";

export function AssistantPage() {
  const { state } = useLlmCredentials();
  const logRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [nextId, setNextId] = useState(1);

  const canChat = state.status === "saved" && state.credentials.is_active;

  // Keep the newest message in view
  useEffect(
    function () {
      const log = logRef.current;
      if (log !== null) {
        log.scrollTop = log.scrollHeight;
      }
    },
    [messages, waiting],
  );

  async function send(prompt: string) {
    const trimmed = prompt.trim();
    if (trimmed === "" || waiting || !canChat) {
      return;
    }

    const mine: ChatMessage = { id: nextId, from: "me", text: trimmed };
    let conversation = [...messages, mine];
    setMessages(conversation);
    setNextId(nextId + 2);
    setDraft("");
    setWaiting(true);

    let reply: ChatMessage;
    try {
      const answer = await api.askAssistant(trimmed);
      reply = { id: nextId + 1, from: "assistant", text: answer.message };
    } catch (error) {
      // The person chatting gets a plain message; the details go to the console for developers
      console.error("Assistant request failed", error);
      reply = { id: nextId + 1, from: "failed", text: ASSISTANT_FAILED_MESSAGE };
    }

    conversation = [...conversation, reply];
    setMessages(conversation);
    setWaiting(false);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    send(draft);
  }

  return (
    <section aria-label="Assistant">
      <div className="page-head">
        <h1 className="page-title">Assistant</h1>
      </div>

      <Panel
        title="Ask about your money"
        className="chat-panel"
        aside={
          state.status === "saved" ? <span className="panel-hint">Using {state.credentials.model}</span> : undefined
        }
      >
        <div className="chat-log" ref={logRef} aria-live="polite">
          {state.status === "loading" && <p className="loading">Loading…</p>}

          {state.status === "error" && (
            <p className="empty-state" role="alert">
              {state.message}
            </p>
          )}

          {state.status === "none" && (
            <div className="chat-empty">
              <p>Add your Gemini key to start asking questions.</p>
              <Link to="/settings" className="button-primary">
                Add key in Settings
              </Link>
            </div>
          )}

          {state.status === "saved" && !state.credentials.is_active && (
            <div className="chat-empty">
              <p>The assistant is paused.</p>
              <Link to="/settings" className="button-quiet">
                Turn it on in Settings
              </Link>
            </div>
          )}

          {canChat && messages.length === 0 && (
            <div className="chat-empty">
              <p>Ask about your spending, or describe a transaction to record.</p>
            </div>
          )}

          {messages.map(function (message) {
            if (message.from === "failed") {
              return (
                <div className="msg failed" key={message.id} role="alert">
                  {message.text}
                </div>
              );
            }
            return (
              <div className={message.from === "me" ? "msg me" : "msg bot"} key={message.id}>
                {message.text}
              </div>
            );
          })}

          {waiting && <div className="msg bot thinking">Thinking…</div>}
        </div>

        {canChat && (
          <div className="chat-foot">
            {messages.length === 0 && (
              <div className="suggestions">
                {SUGGESTIONS.map(function (suggestion) {
                  return (
                    <button
                      type="button"
                      key={suggestion}
                      onClick={function () {
                        send(suggestion);
                      }}
                    >
                      {suggestion}
                    </button>
                  );
                })}
              </div>
            )}
            <form className="composer" onSubmit={handleSubmit}>
              <input
                type="text"
                maxLength={MAX_PROMPT_LENGTH}
                placeholder="Ask a question or describe a transaction"
                aria-label="Message"
                value={draft}
                onChange={function (event) {
                  setDraft(event.target.value);
                }}
              />
              <button type="submit" className="button-primary" disabled={waiting || draft.trim() === ""}>
                Send
              </button>
            </form>
          </div>
        )}
      </Panel>
    </section>
  );
}
