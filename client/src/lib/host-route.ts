import { headers } from "next/headers";

export type HostRoute =
  | { kind: "platform" }
  | { kind: "tenant"; tenantSlug: string }
  | { kind: "unknown" };

export function classifyHostname(value: string): HostRoute {
  const rootDomain = process.env.NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN;
  if (!rootDomain) return { kind: "unknown" };

  const hostname = value.toLowerCase().split(":", 1)[0].replace(/\.$/, "");
  const normalizedRootDomain = rootDomain.toLowerCase().replace(/\.$/, "");

  if (
    hostname === normalizedRootDomain ||
    hostname === `www.${normalizedRootDomain}` ||
    hostname.endsWith(".vercel.app")
  ) {
    return { kind: "platform" };
  }

  const suffix = `.${normalizedRootDomain}`;
  if (!hostname.endsWith(suffix)) return { kind: "unknown" };

  const tenantSlug = hostname.slice(0, -suffix.length);
  if (!tenantSlug || tenantSlug.includes(".")) return { kind: "unknown" };

  return { kind: "tenant", tenantSlug };
}

export async function getHostRoute(): Promise<HostRoute> {
  const requestHeaders = await headers();
  const tenantSlug = requestHeaders.get("x-tenant-slug");
  if (tenantSlug && /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(tenantSlug)) {
    return { kind: "tenant", tenantSlug };
  }

  const hostname = requestHeaders.get("host");
  return hostname ? classifyHostname(hostname) : { kind: "platform" };
}
