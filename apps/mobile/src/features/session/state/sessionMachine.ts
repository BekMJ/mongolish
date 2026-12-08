export type AuthSession = {
  accessToken: string;
  refreshToken: string;
  userId: string;
  email: string;
  issuedAt: string;
  expiresAt: string | null;
};

export type SessionBootstrapSnapshot =
  | {
      mode: "guest";
      guestId: string | null;
      onboardingCompleted: boolean;
    }
  | {
      mode: "authenticated";
      guestId: string | null;
      onboardingCompleted: boolean;
      authSession: AuthSession;
    };

export type SessionState =
  | {
      status: "bootstrapping";
      guestId: null;
      onboardingCompleted: false;
      authSession: null;
      sessionErrorKey: null;
    }
  | {
      status: "guest";
      guestId: string | null;
      onboardingCompleted: boolean;
      authSession: null;
      sessionErrorKey: string | null;
    }
  | {
      status: "authenticated";
      guestId: string | null;
      onboardingCompleted: boolean;
      authSession: AuthSession;
      sessionErrorKey: string | null;
    };

export type SessionEvent =
  | { type: "BOOTSTRAP_RESOLVED"; snapshot: SessionBootstrapSnapshot }
  | { type: "COMPLETE_ONBOARDING_AS_GUEST"; guestId: string }
  | { type: "COMPLETE_ONBOARDING_AUTHENTICATED"; authSession: AuthSession; guestId: string | null }
  | {
      type: "SIGN_IN_SUCCEEDED";
      authSession: AuthSession;
      guestId: string | null;
      onboardingCompleted: boolean;
    }
  | { type: "SIGN_OUT_TO_GUEST"; guestId: string; onboardingCompleted: boolean }
  | { type: "SESSION_INVALIDATED"; guestId: string; errorKey: string }
  | { type: "ACCOUNT_DELETED" }
  | { type: "CLEAR_SESSION_ERROR" };

export const initialSessionState: SessionState = {
  status: "bootstrapping",
  guestId: null,
  onboardingCompleted: false,
  authSession: null,
  sessionErrorKey: null,
};

const createGuestState = (
  guestId: string | null,
  onboardingCompleted: boolean,
  sessionErrorKey: string | null = null
): SessionState => ({
  status: "guest",
  guestId,
  onboardingCompleted,
  authSession: null,
  sessionErrorKey,
});

export const sessionReducer = (state: SessionState, event: SessionEvent): SessionState => {
  switch (event.type) {
    case "BOOTSTRAP_RESOLVED":
      if (event.snapshot.mode === "authenticated") {
        return {
          status: "authenticated",
          guestId: event.snapshot.guestId,
          onboardingCompleted: event.snapshot.onboardingCompleted,
          authSession: event.snapshot.authSession,
          sessionErrorKey: null,
        };
      }

      return createGuestState(event.snapshot.guestId, event.snapshot.onboardingCompleted);
    case "COMPLETE_ONBOARDING_AS_GUEST":
      return createGuestState(event.guestId, true);
    case "COMPLETE_ONBOARDING_AUTHENTICATED":
      return {
        status: "authenticated",
        guestId: event.guestId,
        onboardingCompleted: true,
        authSession: event.authSession,
        sessionErrorKey: null,
      };
    case "SIGN_IN_SUCCEEDED":
      return {
        status: "authenticated",
        guestId: event.guestId,
        onboardingCompleted: event.onboardingCompleted,
        authSession: event.authSession,
        sessionErrorKey: null,
      };
    case "SIGN_OUT_TO_GUEST":
      return createGuestState(event.guestId, event.onboardingCompleted);
    case "SESSION_INVALIDATED":
      return createGuestState(event.guestId, true, event.errorKey);
    case "ACCOUNT_DELETED":
      return createGuestState(null, false);
    case "CLEAR_SESSION_ERROR":
      if (state.sessionErrorKey === null) {
        return state;
      }

      if (state.status === "authenticated") {
        return {
          ...state,
          sessionErrorKey: null,
        };
      }

      return createGuestState(state.guestId, state.onboardingCompleted, null);
    default:
      return state;
  }
};
