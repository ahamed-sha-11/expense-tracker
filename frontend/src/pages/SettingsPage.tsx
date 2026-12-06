// Settings: account details, log out, and the Gemini key the assistant uses.

import { useId } from "react";
import { useAuth, useUser } from "../auth/AuthContext";
import { CategoriesPanel } from "../components/CategoriesPanel";
import { GeminiKeyPanel } from "../components/GeminiKeyPanel";
import { Panel } from "../components/Panel";
import { Picklist } from "../components/Picklist";
import { timezoneOptions } from "../lib/timezones";

export function SettingsPage() {
  const user = useUser();
  const { logOut } = useAuth();

  const usernameId = useId();
  const emailId = useId();
  const timezoneLabelId = useId();
  const timezoneHintId = useId();

  return (
    <section aria-label="Settings">
      <div className="page-head">
        <h1 className="page-title">Settings</h1>
      </div>

      <div className="settings">
        <Panel title="Account">
          <div className="panel-body">
            <p className="panel-hint">Dates and monthly totals use your timezone.</p>
            <div className="field">
              <label className="field-label" htmlFor={usernameId}>
                Username
              </label>
              <input id={usernameId} type="text" value={user.username} readOnly />
            </div>
            <div className="field">
              <label className="field-label" htmlFor={emailId}>
                Email
              </label>
              <input id={emailId} type="text" value={user.email} readOnly />
            </div>
            <div className="field">
              <span className="field-label" id={timezoneLabelId}>
                Timezone
              </span>
              <Picklist
                labelId={timezoneLabelId}
                options={timezoneOptions(user.timezone)}
                value={user.timezone}
                searchable={true}
                disabled={true}
                onChange={function () {
                  // Changing the timezone needs a backend endpoint that doesn't exist yet
                }}
              />
              <p className="panel-hint" id={timezoneHintId}>
                Set when you signed up. Changing it isn't available yet.
              </p>
            </div>
            <button type="button" className="button-quiet" onClick={logOut}>
              Log out
            </button>
          </div>
        </Panel>

        <GeminiKeyPanel />

        <CategoriesPanel />
      </div>
    </section>
  );
}
