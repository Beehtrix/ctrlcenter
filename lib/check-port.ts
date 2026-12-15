// The port each kind of check contacts (#902), in one place for the checker
// (lib/status-check.ts), Admin → Monitors' rules and the status detail's
// Target, which had each written the rule out and drifted apart (#898).
import type { CheckType } from "./status";

// What the check reads from the app's address: the port written in it, if
// any, and whether it's https.
export type AddressPort = { urlPort: number | null; https: boolean };

export function addressPort(url: string): AddressPort {
  try {
    const u = new URL(url.trim());
    return { urlPort: u.port ? Number(u.port) : null, https: u.protocol === "https:" };
  } catch {
    return { urlPort: null, https: false };
  }
}

// The port a check of this kind contacts, or null for one that has none of
// its own (HTTP, keyword and JSON follow the address; ping has no port; a
// push check contacts nothing). TCP: the app's port, else the address's,
// else its scheme's. DNS: the app's port, else 53, never the address's,
// which is the web UI's. TLS: the app's, else the address's, else 443.
export function checkPort(type: CheckType, port: number | null | undefined, { urlPort, https }: AddressPort): number | null {
  switch (type) {
    case "tcp":
      return port ?? urlPort ?? (https ? 443 : 80);
    case "dns":
      return port ?? 53;
    case "tls":
      return port ?? urlPort ?? 443;
    default:
      return null;
  }
}
