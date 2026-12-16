import { NextRequest, NextResponse } from "next/server";

const TENANT_PREFIX = "/store/";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!pathname.startsWith(TENANT_PREFIX)) {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.delete("x-tenant-slug");
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  const remainder = pathname.slice(TENANT_PREFIX.length);
  const [slug, ...segments] = remainder.split("/");
  if (!slug || !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(slug)) {
    return new NextResponse("Store not found", { status: 404 });
  }

  const destination = request.nextUrl.clone();
  destination.pathname = segments.length ? `/${segments.join("/")}` : "/";
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-tenant-slug", slug);
  return NextResponse.rewrite(destination, { request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/store/:path*"],
};
