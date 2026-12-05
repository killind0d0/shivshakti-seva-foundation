import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { siteStatus } from "@/config/siteStatus";

export function middleware(request: NextRequest) {
  if (!siteStatus.suspended) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      { error: siteStatus.heading, message: siteStatus.message },
      { status: 503 }
    );
  }

  if (pathname === "/suspended") {
    return NextResponse.next();
  }

  return NextResponse.rewrite(new URL("/suspended", request.url), {
    status: 503,
  });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon-192.png|manifest.json).*)"],
};
