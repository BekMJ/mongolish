import { useEffect, useRef } from "react";
import { Linking } from "react-native";
import { useSession } from "../../features/session/providers/SessionProvider";
import {
  executeDevAutomationCommand,
  logDevAutomationFailure,
  logDevAutomationSuccess,
  parseDevAutomationUrl,
} from "./devAutomation";

export function DevAutomationBridge() {
  const { continueAsGuest, route, signIn, signOut, state } = useSession();
  const lastHandledCommandIdRef = useRef<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const handleUrl = async (url: string) => {
      const command = parseDevAutomationUrl(url);

      if (!command) {
        return;
      }

      if (lastHandledCommandIdRef.current === command.id) {
        return;
      }

      lastHandledCommandIdRef.current = command.id;

      try {
        const result = await executeDevAutomationCommand(command, {
          continueAsGuest,
          sessionSignIn: signIn,
          sessionSignOut: signOut,
          getSessionState: () => state,
          getSessionRoute: () => route,
        });

        if (isMounted) {
          logDevAutomationSuccess(result);
        }
      } catch (error) {
        if (isMounted) {
          logDevAutomationFailure(command, error);
        }
      }
    };

    void Linking.getInitialURL()
      .then((url) => {
        if (url) {
          return handleUrl(url);
        }

        return undefined;
      })
      .catch(() => undefined);

    const subscription = Linking.addEventListener("url", ({ url }) => {
      void handleUrl(url);
    });

    return () => {
      isMounted = false;
      subscription.remove();
    };
  }, [continueAsGuest, route, signIn, signOut, state]);

  return null;
}
