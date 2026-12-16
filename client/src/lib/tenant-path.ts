export function tenantHref(
  tenantSlug: string | null | undefined,
  path: string,
): string {
  if (
    !tenantSlug ||
    process.env.NEXT_PUBLIC_TENANT_ROUTING_MODE !== "path" ||
    !path.startsWith("/") ||
    path.startsWith("//")
  ) {
    return path;
  }

  const normalizedPath = path === "/" ? "" : path;
  return `/store/${encodeURIComponent(tenantSlug)}${normalizedPath}`;
}
