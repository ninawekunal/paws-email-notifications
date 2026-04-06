import type { ElementType } from "react";
import AlternateEmailRoundedIcon from "@mui/icons-material/AlternateEmailRounded";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import PetsRoundedIcon from "@mui/icons-material/PetsRounded";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";

export type AppNavItem = {
  label: string;
  mobileLabel?: string;
  to: string;
  description: string;
  Icon: ElementType;
};

export const appNavItems: AppNavItem[] = [
  {
    label: "Dashboard",
    to: "/",
    description: "Shelter overview and summary metrics.",
    Icon: DashboardRoundedIcon,
  },
  {
    label: "Animals",
    to: "/animals",
    description: "Browse the current adoptable animal inventory.",
    Icon: PetsRoundedIcon,
  },
  {
    label: "Subscribers",
    to: "/subscribers",
    description: "Manage email subscribers and notification audiences.",
    Icon: AlternateEmailRoundedIcon,
  },
  {
    label: "Scraper Rules",
    mobileLabel: "Rules",
    to: "/scraper-rules",
    description: "Configure scraper timing and processing rules.",
    Icon: TuneRoundedIcon,
  },
];

export function getNavItemForPath(pathname: string) {
  const normalizedPath = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");

  return (
    appNavItems.find((item) =>
      item.to === "/"
        ? normalizedPath === "/"
        : normalizedPath === item.to || normalizedPath.startsWith(`${item.to}/`),
    ) ?? appNavItems[0]
  );
}
