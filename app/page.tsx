/**
 * Root landing page — users land here and the product starts immediately.
 *
 * Replace the content below with your product's main UI.
 * No auth wall, no redirect. Dashboard and all other pages are
 * accessible directly via their URLs.
 *
 * Full marketing landing components (hero, pricing, testimonials, etc.)
 * are preserved in components/landing/ for when you need them.
 */
import Link from "next/link";

export default function RootPage() {
  return (
    <main className="min-h-screen bg-background flex flex-col items-center justify-center gap-8 px-4">
      <div className="flex flex-col items-center gap-3 text-center">
        <h1 className="text-4xl font-bold tracking-tight">
          {process.env.NEXT_PUBLIC_APP_NAME ?? "Your App"}
        </h1>
        <p className="text-muted-foreground text-lg max-w-md">
          Your product starts here. Replace this page with your main product UI.
        </p>
      </div>

      <div className="flex gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center justify-center rounded-md bg-primary text-primary-foreground px-6 py-2.5 text-sm font-medium transition-colors hover:bg-primary/90"
        >
          Open Dashboard →
        </Link>
      </div>

      <p className="text-xs text-muted-foreground">
        Auth is off · All pages are public ·{" "}
        <code className="bg-muted px-1 py-0.5 rounded">NEXT_PUBLIC_AUTH_ENABLED=true</code>{" "}
        to enable login
      </p>
    </main>
  );
}
