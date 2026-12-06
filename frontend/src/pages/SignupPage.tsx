// Create an account. The timezone decides which day each transaction counts towards.

import { useId, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { Picklist } from "../components/Picklist";
import { browserTimezone, timezoneOptions } from "../lib/timezones";
import { AuthLayout } from "./AuthLayout";

export function SignupPage() {
  const { signUp } = useAuth();
  const emailId = useId();
  const usernameId = useId();
  const passwordId = useId();
  const passwordHintId = useId();
  const timezoneLabelId = useId();

  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [timezone, setTimezone] = useState(browserTimezone());
  const [problem, setProblem] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [working, setWorking] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setProblem(null);
    setFieldErrors({});
    setWorking(true);

    try {
      await signUp({ email: email.trim(), username: username.trim(), password: password, timezone: timezone });
    } catch (error) {
      setWorking(false);
      if (error instanceof ApiError) {
        setProblem(error.message);
        setFieldErrors(error.fieldErrors);
      } else {
        setProblem("Couldn't create the account. Try again.");
      }
    }
  }

  return (
    <AuthLayout title="Create an account">
      <form className="panel-body" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label className="field-label" htmlFor={emailId}>
            Email
          </label>
          <input
            id={emailId}
            type="text"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={function (event) {
              setEmail(event.target.value);
            }}
          />
          {fieldErrors.email !== undefined && <p className="field-error">{fieldErrors.email}</p>}
        </div>
        <div className="field">
          <label className="field-label" htmlFor={usernameId}>
            Username
          </label>
          <input
            id={usernameId}
            type="text"
            autoComplete="username"
            maxLength={50}
            value={username}
            onChange={function (event) {
              setUsername(event.target.value);
            }}
          />
          {fieldErrors.username !== undefined && <p className="field-error">{fieldErrors.username}</p>}
        </div>
        <div className="field">
          <label className="field-label" htmlFor={passwordId}>
            Password
          </label>
          <input
            id={passwordId}
            type="password"
            autoComplete="new-password"
            maxLength={20}
            aria-describedby={passwordHintId}
            value={password}
            onChange={function (event) {
              setPassword(event.target.value);
            }}
          />
          <p className="panel-hint" id={passwordHintId}>
            8 to 20 characters: letters, numbers and symbols.
          </p>
          {fieldErrors.password !== undefined && <p className="field-error">{fieldErrors.password}</p>}
        </div>
        <div className="field">
          <span className="field-label" id={timezoneLabelId}>
            Timezone
          </span>
          <Picklist
            labelId={timezoneLabelId}
            options={timezoneOptions(timezone)}
            value={timezone}
            searchable={true}
            onChange={setTimezone}
          />
          {fieldErrors.timezone !== undefined && <p className="field-error">{fieldErrors.timezone}</p>}
        </div>

        {problem !== null && (
          <p className="form-error" role="alert">
            {problem}
          </p>
        )}

        <button type="submit" className="button-primary wide" disabled={working}>
          {working ? "Creating account…" : "Create account"}
        </button>
        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
