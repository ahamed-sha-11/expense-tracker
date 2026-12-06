// Loads the user's saved Gemini key details (never the key itself: the backend only sends a masked copy).

import { useEffect, useState } from "react";
import { ApiError } from "../api/client";
import * as api from "../api/endpoints";
import type { LlmCredentials } from "../api/types";

export type CredentialsState =
  | { status: "loading" }
  | { status: "none" }
  | { status: "saved"; credentials: LlmCredentials }
  | { status: "error"; message: string };

export function useLlmCredentials() {
  const [state, setState] = useState<CredentialsState>({ status: "loading" });

  useEffect(function () {
    let cancelled = false;

    api
      .getLlmCredentials()
      .then(function (credentials) {
        if (!cancelled) {
          setState({ status: "saved", credentials: credentials });
        }
      })
      .catch(function (error: Error) {
        if (cancelled) {
          return;
        }
        // 404 just means no key has been saved yet
        if (error instanceof ApiError && error.status === 404) {
          setState({ status: "none" });
        } else {
          setState({ status: "error", message: error.message });
        }
      });

    return function () {
      cancelled = true;
    };
  }, []);

  return { state: state, setState: setState };
}
