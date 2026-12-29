import en from "../../dictionaries/en.json";
import zh from "../../dictionaries/zh.json";

export const supportedLangs = ["en", "zh"] as const;
export type SupportedLang = (typeof supportedLangs)[number];

export const SITE_URL = "https://www.pohvii.cloud";

export type Dictionary = typeof en;

const dictionaries: Record<SupportedLang, Dictionary> = { en, zh };

export function isSupportedLang(value: string): value is SupportedLang {
  return value === "en" || value === "zh";
}

export function getDictionary(lang: SupportedLang): Dictionary {
  return dictionaries[lang];
}

export function getLanguageSwitchPath(
  pathname: string,
  currentLang: SupportedLang,
  targetLang: SupportedLang
): string {
  const detailPattern = new RegExp(
    `^/${currentLang}/blog/(?!page(?:/|$))[^/]+/?$`
  );
  const blogPagePattern = new RegExp(`^/${currentLang}/blog/page/[0-9]+/?$`);
  if (
    detailPattern.test(pathname) ||
    (currentLang !== targetLang && blogPagePattern.test(pathname))
  ) {
    return `/${targetLang}/blog/`;
  }

  const tagDetailPattern = new RegExp(`^/${currentLang}/tag/[^/]+(?:/.*)?$`);
  if (tagDetailPattern.test(pathname)) {
    return `/${targetLang}/tag/`;
  }

  if (pathname === `/${currentLang}` || pathname === `/${currentLang}/`) {
    return `/${targetLang}/`;
  }

  if (pathname.startsWith(`/${currentLang}/`)) {
    return pathname.replace(`/${currentLang}/`, `/${targetLang}/`);
  }

  return `/${targetLang}/`;
}
