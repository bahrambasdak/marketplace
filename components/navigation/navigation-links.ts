import {
  House,
  LayoutDashboard,
  LayoutGrid,
  PackagePlus,
  Store,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type NavigationLink = {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
};

export const navigationLinks = [
  {
    id: "home",
    label: "Home",
    href: "/",
    icon: House,
  },
  {
    id: "products",
    label: "Products",
    href: "/products",
    icon: LayoutGrid,
  },
  {
    id: "dashboard",
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    id: "add-product",
    label: "Add product",
    href: "/dashboard/products/new",
    icon: PackagePlus,
  },
  {
    id: "add-store",
    label: "Add store",
    href: "/dashboard/stores/new",
    icon: Store,
  },
] satisfies readonly NavigationLink[];

export function isNavigationLinkActive(
  pathname: string,
  href: string,
  exact = false,
) {
  if (exact) {
    return pathname === href;
  }

  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function getActiveNavigationLink(pathname: string) {
  return navigationLinks.find((link) =>
    isNavigationLinkActive(pathname, link.href, link.exact),
  );
}
