"use client";

import React, { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { LogOut, Menu, Store, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { signOutAction } from "@/src/features/auth/actions";
import {
  getActiveNavigationLink,
  isNavigationLinkActive,
  navigationLinks,
} from "@/components/navigation/navigation-links";

type GlobalNavigationProps = {
  placement: "desktop" | "mobile";
};

function SignOutControl() {
  return (
    <form action={signOutAction}>
      <button className="sidebar-link sidebar-action-button" type="submit">
        <LogOut aria-hidden="true" />
        <span>Sign out</span>
      </button>
    </form>
  );
}

export function GlobalNavigation({ placement }: GlobalNavigationProps) {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const mobileMenuToggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  if (placement === "desktop") {
    return (
      <>
        <nav aria-label="Primary navigation">
          {navigationLinks.map(({ id, label, href, icon: Icon, exact }) => {
            const isActive = isNavigationLinkActive(pathname, href, exact);

            return (
              <Link
                key={id}
                className="sidebar-link"
                href={href}
                aria-current={isActive ? "page" : undefined}
              >
                <Icon aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
        <SignOutControl />
      </>
    );
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && isMobileMenuOpen) {
      setIsMobileMenuOpen(false);
      mobileMenuToggleRef.current?.focus();
    }
  }

  function closeMobileMenu() {
    setIsMobileMenuOpen(false);
  }

  return (
    <div className="mobile-navigation" onKeyDown={handleKeyDown}>
      <button
        ref={mobileMenuToggleRef}
        className="mobile-navigation-toggle"
        type="button"
        aria-label={
          isMobileMenuOpen ? "Close navigation menu" : "Open navigation menu"
        }
        aria-expanded={isMobileMenuOpen}
        aria-controls="mobile-primary-navigation"
        onClick={() => setIsMobileMenuOpen((isOpen) => !isOpen)}
      >
        <Menu className="menu-icon" aria-hidden="true" />
        <X className="close-icon" aria-hidden="true" />
      </button>
      <div
        id="mobile-primary-navigation"
        className="mobile-menu-panel"
        hidden={!isMobileMenuOpen}
      >
        <Link
          className="brand-link"
          href="/"
          aria-label="Marketplace home"
          onClick={closeMobileMenu}
        >
          <span className="brand-mark">
            <Store aria-hidden="true" />
          </span>
          <span>marketplace</span>
        </Link>
        <nav aria-label="Mobile primary navigation">
          {navigationLinks.map(({ id, label, href, icon: Icon, exact }) => {
            const isActive = isNavigationLinkActive(pathname, href, exact);

            return (
              <Link
                key={id}
                className="sidebar-link"
                href={href}
                aria-current={isActive ? "page" : undefined}
                onClick={closeMobileMenu}
              >
                <Icon aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
        <SignOutControl />
      </div>
    </div>
  );
}

export function CurrentNavigationLabel() {
  const pathname = usePathname();
  return <>{getActiveNavigationLink(pathname)?.label ?? "Marketplace"}</>;
}
