"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import { Button } from "@/components/ui/button";

import en from "../../dictionaries/en.json";
import zh from "../../dictionaries/zh.json";

const DICTS = { en, zh } as const;

function resolveNotFoundLang(
  params: { lang?: string } | null
): keyof typeof DICTS {
  return params?.lang === "zh" ? "zh" : "en";
}

export default function NotFound() {
  const lang = resolveNotFoundLang(useParams<{ lang?: string }>());
  const dict = DICTS[lang];

  return (
    <div className="flex min-h-[65vh] flex-col items-center justify-center gap-6 px-6 py-24 text-center">
      <h1 className="text-5xl font-semibold tracking-tight">
        {dict.NotFound.title}
      </h1>
      <p className="max-w-md text-base text-muted-foreground">
        {dict.NotFound.message}
      </p>
      <Button asChild className="mt-2">
        <Link href={`/${lang}`}>{dict.NotFound.cta}</Link>
      </Button>
    </div>
  );
}
