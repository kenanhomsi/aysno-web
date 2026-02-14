"use client";

import { useTheme } from "next-themes";
import { useTranslation } from "react-i18next";
import {
  Moon,
  Sun,
  Languages,
  User,
  LogOut,
  Menu,
  Search,
  Settings,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/providers/AuthProvider";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useCommandPalette } from "@/hooks/useCommandPalette";

export function Header({
  onMenuClick,
  className,
}: {
  onMenuClick?: () => void;
  className?: string;
}) {
  const { theme, setTheme } = useTheme();
  const { t, i18n } = useTranslation();
  const { user, appUser, signOut } = useAuth();
  const { setOpen } = useCommandPalette();

  const toggleLang = () => {
    const next = i18n.language === "en" ? "ar" : "en";
    i18n.changeLanguage(next);
  };

  const initials = appUser?.full_name
    ? appUser.full_name
      .split(" ")
      .map((n: string) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
    : "U";

  return (
    <header
      className={cn(
        "flex h-16 items-center justify-between gap-4 border-b border-border bg-card/80 px-4 backdrop-blur-sm md:px-6",
        className
      )}
    >
      <div className="flex items-center gap-3">
        {onMenuClick && (
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={onMenuClick}
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </Button>
        )}

        {/* Search bar — opens Command Palette */}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="hidden cursor-pointer items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2 text-sm text-muted-foreground transition-colors hover:border-primary/30 hover:bg-muted sm:flex"
        >
          <Search className="size-4" />
          <span className="text-xs">{t("commandPalette.placeholder")}</span>
          <kbd className="ml-8 hidden rounded-md border border-border bg-card px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground lg:inline-block">
            Ctrl K
          </kbd>
        </button>
        {/* Mobile search button */}
        <Button
          variant="ghost"
          size="icon"
          className="sm:hidden size-9 text-muted-foreground"
          onClick={() => setOpen(true)}
          aria-label="Search"
        >
          <Search className="size-5" />
        </Button>
      </div>

      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleLang}
          className="size-9 rounded-lg text-muted-foreground hover:text-foreground"
          aria-label={t("common:language")}
          title={i18n.language === "en" ? "العربية" : "English"}
        >
          <Languages className="size-4" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="size-9 rounded-lg text-muted-foreground hover:text-foreground"
          aria-label={t("common.theme")}
          title={t("common.theme")}
        >
          <Sun className="size-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute size-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
        </Button>

        <div className="mx-1 h-6 w-px bg-border" />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="flex items-center gap-2 rounded-lg px-2 hover:bg-accent"
            >
              <div className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                {initials}
              </div>
              <div className="hidden flex-col items-start md:flex">
                <span className="text-xs font-medium text-foreground">
                  {appUser?.full_name ?? "User"}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {user?.email}
                </span>
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium">
                  {appUser?.full_name ?? "User"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {user?.email}
                </p>
              </div>
            </DropdownMenuLabel>
            {/* <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/profile" className="cursor-pointer">
                <User className="mr-2 size-4" />
                {t("tabs.profile")}
              </Link>
            </DropdownMenuItem> */}
            {/* <DropdownMenuItem asChild>
              <Link href="/profile" className="cursor-pointer">
                <Settings className="mr-2 size-4" />
                Settings
              </Link>
            </DropdownMenuItem> */}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => signOut()}
              className="flex cursor-pointer items-center text-destructive focus:text-destructive"
            >
              <LogOut className="mr-2 size-4" />
              {t("common.logout")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
