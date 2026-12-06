// The centred card used by the log in and sign up screens.

import type { ReactNode } from "react";
import { LeafIcon } from "../components/Icons";

interface AuthLayoutProps {
  title: string;
  children: ReactNode;
}

export function AuthLayout({ title, children }: AuthLayoutProps) {
  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="brand auth-brand">
          <LeafIcon />
          Budget Tracker
        </div>
        <section className="panel" aria-label={title}>
          <div className="panel-head">
            <h1>{title}</h1>
          </div>
          {children}
        </section>
      </div>
    </main>
  );
}
