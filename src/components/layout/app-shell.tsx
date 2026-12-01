import Link from "next/link";

import { MobileNav } from "@/components/layout/mobile-nav";
import { navItems } from "@/components/layout/nav-items";
import { UserMenu } from "@/components/layout/user-menu";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b bg-background">
        <div className="container flex h-16 items-center justify-between gap-4">
          <Link
            href="/"
            className="flex min-h-11 items-center text-lg font-semibold tracking-tight"
          >
            Open English
          </Link>

          <nav aria-label="Main" className="hidden md:block">
            <ul className="flex items-center gap-1">
              {navItems.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="hidden md:block">
            <UserMenu />
          </div>
          <MobileNav />
        </div>
      </header>

      {/* tabIndex allows the skip link to move focus here. */}
      <main id="main" tabIndex={-1} className="flex-1">
        {children}
      </main>

      <footer className="border-t bg-background">
        <div className="container flex min-h-16 items-center py-4 text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} Open English. Learn at your pace.</p>
        </div>
      </footer>
    </div>
  );
}
