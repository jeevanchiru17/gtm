import { NextResponse, type NextRequest } from "next/server";

// Password-protects every page and API route with HTTP Basic auth.
// The dashboard can post to Reddit as your account, so it must not be public.
// Any username works; the password is DEMO_PASSWORD.

export function middleware(req: NextRequest) {
  const password = process.env.DEMO_PASSWORD;

  if (!password) {
    // Fail closed in production; allow local dev without a password.
    if (process.env.NODE_ENV === "production") {
      return new NextResponse("Set DEMO_PASSWORD in your environment variables.", { status: 503 });
    }
    return NextResponse.next();
  }

  const header = req.headers.get("authorization") ?? "";
  if (header.startsWith("Basic ")) {
    try {
      const decoded = atob(header.slice(6));
      const supplied = decoded.slice(decoded.indexOf(":") + 1);
      if (safeEqual(supplied, password)) return NextResponse.next();
    } catch {
      // fall through to 401
    }
  }

  return new NextResponse("Authentication required.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Reply demo", charset="UTF-8"' },
  });
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
