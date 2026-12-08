import type { AuthSession } from "../../session/state/sessionMachine";

export type AccountDeletionRequestResult = {
  mode: "guest_local" | "remote_requested";
  requestedAt: string;
};

export type AccountDeletionRequestErrorCode =
  | "ACCOUNT_DELETION_UNCONFIGURED"
  | "ACCOUNT_DELETION_FAILED";

export class AccountDeletionRequestError extends Error {
  readonly code: AccountDeletionRequestErrorCode;

  constructor(code: AccountDeletionRequestErrorCode, message: string) {
    super(message);
    this.name = "AccountDeletionRequestError";
    this.code = code;
  }
}

const trimTrailingSlash = (value: string): string => value.replace(/\/$/, "");

export const getAccountDeletionUrl = (): string | null => {
  const configuredUrl = process.env.EXPO_PUBLIC_ACCOUNT_DELETION_URL?.trim();

  return configuredUrl ? trimTrailingSlash(configuredUrl) : null;
};

export const requestAuthenticatedAccountDeletion = async (
  authSession: AuthSession,
  requestedAt = new Date().toISOString()
): Promise<AccountDeletionRequestResult> => {
  const deletionUrl = getAccountDeletionUrl();

  if (!deletionUrl) {
    throw new AccountDeletionRequestError(
      "ACCOUNT_DELETION_UNCONFIGURED",
      "Account deletion requires EXPO_PUBLIC_ACCOUNT_DELETION_URL for App Store builds."
    );
  }

  const response = await fetch(deletionUrl, {
    method: "POST",
    headers: {
      authorization: `Bearer ${authSession.accessToken}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      email: authSession.email,
      requestedAt,
      userId: authSession.userId,
    }),
  });

  if (!response.ok) {
    throw new AccountDeletionRequestError(
      "ACCOUNT_DELETION_FAILED",
      "Account deletion endpoint rejected the request."
    );
  }

  return {
    mode: "remote_requested",
    requestedAt,
  };
};

export const createGuestDeletionResult = (
  requestedAt = new Date().toISOString()
): AccountDeletionRequestResult => ({
  mode: "guest_local",
  requestedAt,
});
