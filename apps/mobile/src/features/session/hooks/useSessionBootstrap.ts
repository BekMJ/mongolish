import { useEffect } from "react";
import { triggerAuthenticatedSync } from "../../sync/orchestration/syncOrchestrator";
import { SessionEvent } from "../state/sessionMachine";
import { PersistedSessionRecord, readPersistedSession } from "../storage/sessionStorage";

export const toBootstrapEvent = (persisted: PersistedSessionRecord | null): SessionEvent => {
  if (persisted?.auth) {
    return {
      type: "BOOTSTRAP_RESOLVED",
      snapshot: {
        mode: "authenticated",
        guestId: persisted.guest.id,
        onboardingCompleted: persisted.guest.onboarding_completed,
        authSession: persisted.auth,
      },
    };
  }

  return {
    type: "BOOTSTRAP_RESOLVED",
    snapshot: {
      mode: "guest",
      guestId: persisted?.guest.id ?? null,
      onboardingCompleted: persisted?.guest.onboarding_completed ?? false,
    },
  };
};

export function useSessionBootstrap(dispatch: (event: SessionEvent) => void): void {
  useEffect(() => {
    let isActive = true;

    const hydrateSession = async () => {
      try {
        const persisted = await readPersistedSession();

        if (!isActive) {
          return;
        }

        dispatch(toBootstrapEvent(persisted));

        if (persisted?.auth) {
          void triggerAuthenticatedSync({
            userId: persisted.auth.userId,
            trigger: "bootstrap",
          }).catch(() => undefined);
        }
      } catch (_error) {
        if (!isActive) {
          return;
        }

        dispatch(toBootstrapEvent(null));
      }
    };

    hydrateSession();

    return () => {
      isActive = false;
    };
  }, [dispatch]);
}
