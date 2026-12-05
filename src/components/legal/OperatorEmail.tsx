"use client";

import { useSyncExternalStore } from "react";
import { operatorEmail } from "@/lib/legal";

const subscribeToNothing = () => () => {};
const emailOnClient = () => operatorEmail();
const noEmailOnServer = () => null;

export function OperatorEmail({ linkClassName }: { linkClassName: string }) {
  const email = useSyncExternalStore(subscribeToNothing, emailOnClient, noEmailOnServer);
  return (
    <p>
      E-Mail:{" "}
      {email ? (
        <a href={`mailto:${email}`} className={linkClassName}>
          {email}
        </a>
      ) : (
        <span className="text-muted">wird mit aktiviertem JavaScript angezeigt</span>
      )}
    </p>
  );
}
