import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { type NextFetchEvent, type NextRequest, NextResponse } from "next/server";

const isPublicRoute = createRouteMatcher([
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/api/health",
  "/api/webhooks/(.*)",
]);

// Clerk middleware for production — enforces auth on protected routes
const withClerkAuth = clerkMiddleware(async (auth, req) => {
  if (!isPublicRoute(req)) {
    const { userId } = await auth();
    if (!userId) {
      const signInUrl = new URL("/sign-in", req.url);
      signInUrl.searchParams.set("redirect_url", req.nextUrl.pathname);
      return NextResponse.redirect(signInUrl);
    }
  }
});

// Auth is only enforceable when Clerk is actually configured. On deployments
// without Clerk keys (e.g. the demo/pilot instance) we run open instead of
// crashing the edge runtime with MIDDLEWARE_INVOCATION_FAILED.
const clerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

export default function middleware(req: NextRequest, event: NextFetchEvent) {
  const host = req.nextUrl.hostname;
  const isLocalhost = host === "localhost" || host === "127.0.0.1";

  // Localhost = admin device, or Clerk not configured = open demo.
  // Either way, bypass Clerk entirely.
  if (isLocalhost || !clerkConfigured) {
    if (req.nextUrl.pathname === "/") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    return NextResponse.next();
  }

  // Production with Clerk configured: pass the real NextFetchEvent so the
  // Vercel edge runtime (waitUntil, etc.) works correctly.
  return withClerkAuth(req, event);
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
