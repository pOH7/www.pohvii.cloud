"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Globe } from "reicon-react/icons/Globe";
import { Menu } from "reicon-react/icons/Menu";
import { Xmark } from "reicon-react/icons/Xmark";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UiIcon } from "@/components/ui/icon";

import type { Dictionary } from "../app/[lang]/dictionaries";
import { ThemeToggle } from "./theme-toggle";

const getNavigationItems = (lang: string) => [
  { key: "home" as const, href: `/${lang}/` },
  { key: "blog" as const, href: `/${lang}/blog/` },
  { key: "about" as const, href: `/${lang}/about/` },
  { key: "contact" as const, href: `/${lang}/contact/` },
];

const languages = [
  { code: "en", name: "English" },
  { code: "zh", name: "中文" },
];

function getLanguageSwitchPath(
  pathname: string,
  currentLang: string,
  newLang: string
) {
  const localizedBlogDetailPattern = new RegExp(
    `^/${currentLang}/blog/(?!page(?:/|$))[^/]+/?$`
  );

  if (localizedBlogDetailPattern.test(pathname)) {
    return `/${newLang}/blog/`;
  }

  if (pathname === `/${currentLang}`) {
    return `/${newLang}`;
  }

  if (pathname.startsWith(`/${currentLang}/`)) {
    return pathname.replace(`/${currentLang}`, `/${newLang}`);
  }

  return `/${newLang}/`;
}

function normalizePath(path: string) {
  return path.length > 1 ? path.replace(/\/+$/, "") : path;
}

type NavigationItem = ReturnType<typeof getNavigationItems>[number];

interface HeaderProps {
  dictionary: Dictionary;
  lang: string;
}

interface MobileNavigationMenuProps {
  dictionary: Dictionary;
  navigationItems: NavigationItem[];
  isActiveNav: (item: NavigationItem) => boolean;
}

function MobileNavigationMenu({
  dictionary,
  navigationItems,
  isActiveNav,
}: MobileNavigationMenuProps) {
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setIsSheetOpen((open) => !open)}
        aria-label={dictionary.Header.toggleMenu}
        aria-expanded={isSheetOpen}
        className="text-foreground"
      >
        <UiIcon icon={isSheetOpen ? Xmark : Menu} />
        <span className="sr-only">{dictionary.Header.toggleMenu}</span>
      </Button>

      {isSheetOpen && (
        <div className="absolute inset-x-0 top-full z-50 rounded-b-xl border-b border-border bg-background/95 p-6 backdrop-blur-md lg:hidden">
          <nav className="flex flex-col gap-1">
            {navigationItems.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                onClick={() => setIsSheetOpen(false)}
                className="rounded-sm px-3 py-3 text-base font-medium text-muted-foreground no-underline transition-colors hover:bg-accent hover:text-foreground data-[active=true]:text-primary"
                data-active={isActiveNav(item)}
              >
                {dictionary.Navigation[item.key]}
              </Link>
            ))}
          </nav>
        </div>
      )}

      {isSheetOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/20 backdrop-blur-xs lg:hidden"
          onClick={() => setIsSheetOpen(false)}
          aria-hidden="true"
        />
      )}
    </>
  );
}

export function Header({ dictionary, lang }: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();

  const currentLang = pathname.startsWith("/zh")
    ? "zh"
    : pathname.startsWith("/en")
      ? "en"
      : lang;
  const navigationItems = getNavigationItems(currentLang);
  const isActiveNav = (item: NavigationItem) => {
    const normalizedPathname = normalizePath(pathname);
    const normalizedHref = normalizePath(item.href);

    if (item.key === "home") {
      return normalizedPathname === normalizedHref;
    }

    if (item.key === "blog") {
      return (
        normalizedPathname === normalizedHref ||
        normalizedPathname.startsWith(`${normalizedHref}/`) ||
        normalizedPathname === `/${currentLang}/tag` ||
        normalizedPathname.startsWith(`/${currentLang}/tag/`)
      );
    }

    return (
      normalizedPathname === normalizedHref ||
      normalizedPathname.startsWith(`${normalizedHref}/`)
    );
  };

  const handleLanguageChange = (newLang: string) => {
    if (newLang === currentLang) return;

    const path = getLanguageSwitchPath(pathname, currentLang, newLang);
    document.cookie = `NEXT_LOCALE=${newLang}; path=/; max-age=31536000; SameSite=Lax`;
    router.push(path);
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="relative mx-auto w-full max-w-6xl px-6 md:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link
            href={`/${currentLang}`}
            className="flex items-center gap-3 text-foreground no-underline transition-opacity hover:opacity-80"
          >
            <div className="size-8 overflow-hidden rounded-sm">
              <Image
                src="/android-chrome-192x192.png"
                alt={dictionary.Header.name}
                width={32}
                height={32}
                className="size-full object-contain"
                priority
                unoptimized
              />
            </div>
            <span className="truncate text-base font-semibold tracking-tight">
              {dictionary.Header.name}
            </span>
          </Link>

          <nav className="hidden items-center gap-8 lg:flex">
            {navigationItems.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                className="text-sm font-medium text-muted-foreground no-underline transition-colors hover:text-foreground data-[active=true]:text-primary"
                data-active={isActiveNav(item)}
              >
                {dictionary.Navigation[item.key]}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="text-foreground">
                  <UiIcon icon={Globe} />
                  <span className="sr-only">Select language</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {languages.map((language) => (
                  <DropdownMenuCheckboxItem
                    key={language.code}
                    checked={currentLang === language.code}
                    onClick={() => handleLanguageChange(language.code)}
                  >
                    {language.name}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <ThemeToggle />

            <div className="lg:hidden">
              <MobileNavigationMenu
                dictionary={dictionary}
                navigationItems={navigationItems}
                isActiveNav={isActiveNav}
              />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
