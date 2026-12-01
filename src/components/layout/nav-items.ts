export type NavItem = {
  href: string;
  label: string;
};

/** Primary navigation, shared by the desktop bar and the mobile drawer. */
export const navItems: NavItem[] = [
  { href: "/", label: "Home" },
  { href: "/lessons", label: "Lessons" },
  { href: "/practice", label: "Practice" },
  { href: "/progress", label: "Progress" },
];
