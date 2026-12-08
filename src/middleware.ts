import { NextRequest, NextResponse } from "next/server";

const THE_STYLE_HOSTS = new Set(["thestyle.uz", "www.thestyle.uz"]);

/**
 * Serve The Style's storefront at the domain root without changing
 * routing for the AZIZ Website platform or any other custom domain.
 */
export function middleware(request: NextRequest) {
  const hostname = request.nextUrl.hostname.toLowerCase();

  if (!THE_STYLE_HOSTS.has(hostname)) {
    return NextResponse.next();
  }

  const pathname = request.nextUrl.pathname;

  // Keep API endpoints, framework assets, public files, and explicit
  // platform/shop routes on their original paths.
  if (
    pathname === "/api" ||
    pathname.startsWith("/api/") ||
    pathname === "/_next" ||
    pathname.startsWith("/_next/") ||
    pathname === "/shop" ||
    pathname.startsWith("/shop/") ||
    pathname === "/l" ||
    pathname.startsWith("/l/") ||
    pathname === "/panel" ||
    pathname.startsWith("/panel/") ||
    pathname === "/login" ||
    pathname.startsWith("/login/") ||
    pathname === "/demo" ||
    pathname.startsWith("/demo/") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = `/shop/thestyle-wear${pathname === "/" ? "" : pathname}`;

  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/:path*"],
};
