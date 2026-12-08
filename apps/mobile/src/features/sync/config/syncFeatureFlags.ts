export type SyncFeatureFlags = {
  transportEnabled: boolean;
};

const DISABLED_FLAG_VALUES = new Set(["0", "false", "off", "disabled"]);

let transportEnabledOverride: boolean | null = null;

const resolveEnvFlag = (): string => {
  return (
    process.env.EXPO_PUBLIC_SYNC_TRANSPORT_ENABLED ??
    process.env.EXPO_PUBLIC_SYNC_ENABLED ??
    "true"
  );
};

export const getSyncFeatureFlags = (): SyncFeatureFlags => {
  if (transportEnabledOverride !== null) {
    return {
      transportEnabled: transportEnabledOverride,
    };
  }

  const rawValue = resolveEnvFlag().trim().toLowerCase();

  return {
    transportEnabled: !DISABLED_FLAG_VALUES.has(rawValue),
  };
};

export const isSyncTransportEnabled = (): boolean => {
  return getSyncFeatureFlags().transportEnabled;
};

export const setSyncTransportEnabledForTests = (
  transportEnabled: boolean | null
): void => {
  transportEnabledOverride = transportEnabled;
};
