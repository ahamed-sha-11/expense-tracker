// Log in with email and password.

import { useId, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { AuthLayout } from "./AuthLayout";

export function LoginPage() {
  const { logIn, notice } = useAuth();
  const emailId = useId();
  const passwordId = useId();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setProblem(null);

    if (email.trim() === "" || password === "") {
      setProblem("Enter your email and password.");
      return;
    }

    setWorking(true);
    try {
      await logIn(email.trim(), password);
    } catch (error) {
      setWorking(false);
      if (error instanceof Error) {
        setProblem(error.message);
      } else {
        setProblem("Couldn't log in. Try again.");
      }
    }
  }

  return (
    <AuthLayout title="Log in">
      <form className="panel-body" onSubmit={handleSubmit} noValidate>
        {notice !== null && problem === null && <p className="notice-text">{notice}</p>}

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
        </div>
        <div className="field">
          <label className="field-label" htmlFor={passwordId}>
            Password
          </label>
          <input
            id={passwordId}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={function (event) {
              setPassword(event.target.value);
            }}
          />
        </div>

        {problem !== null && (
          <p className="form-error" role="alert">
            {problem}
          </p>
        )}

        <button type="submit" className="button-primary wide" disabled={working}>
          {working ? "Logging in…" : "Log in"}
        </button>
        <p className="auth-switch">
          New here? <Link to="/signup">Create an account</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
