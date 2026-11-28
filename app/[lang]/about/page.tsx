import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "reicon-react/icons/ArrowRight";

import { Button } from "@/components/ui/button";
import { UiIcon } from "@/components/ui/icon";
import { supportedLangs } from "@/lib/i18n";
import { buildLanguageAlternates } from "@/lib/seo";

const copy = {
  en: {
    title: "About",
    description:
      "Learn about Léon Zhang, a software engineer who writes about web development, Java, React, TypeScript, and practical software engineering.",
    heading: "I build and document software with a bias toward clarity.",
    intro:
      "This site is a working record of ideas, experiments, and long-form technical writing. The focus stays on durable systems, readable code, and lessons that are useful after the implementation details have changed.",
    focusTitle: "What I care about",
    focusItems: [
      "Practical frontend and backend engineering that ships.",
      "Documentation that helps other people move faster.",
      "Small feedback loops and code that is easy to maintain.",
    ],
    stackTitle: "Current focus",
    stackItems: [
      "Next.js, React, and TypeScript",
      "Java and Spring Boot",
      "Developer tooling, workflows, and self-hosted systems",
    ],
    nextTitle: "Next step",
    nextBody:
      "If you have a question about an article or a specific implementation detail, reach out directly.",
    cta: "Get in touch",
  },
  zh: {
    title: "关于",
    description:
      "了解 Léon Zhang，一名关注 Web 开发、Java、React、TypeScript 和软件工程实践的软件工程师。",
    heading: "我更关注把软件做清楚，而不是把它包装得很复杂。",
    intro:
      "这个站点更像是一份持续更新的工作记录，记录想法、实验和较长篇幅的技术写作。重点始终放在可维护的系统、可读的代码，以及在实现细节变化之后仍然有价值的经验。",
    focusTitle: "我在意的事情",
    focusItems: [
      "能真正交付的前端和后端工程实践。",
      "能帮助别人更快前进的文档与总结。",
      "小而快的反馈循环，以及易于维护的代码。",
    ],
    stackTitle: "当前关注",
    stackItems: [
      "Next.js、React 和 TypeScript",
      "Java 和 Spring Boot",
      "开发工具、工作流和自托管系统",
    ],
    nextTitle: "下一步",
    nextBody: "如果你对我的文章或某个实现细节有疑问，可以直接联系我。",
    cta: "联系我",
  },
} as const;

export default async function AboutPage(props: PageProps<"/[lang]/about">) {
  const { lang } = await props.params;
  const page = copy[lang as keyof typeof copy];

  return (
    <section className="mx-auto w-full max-w-5xl space-y-20 px-6 py-20 md:px-8 md:py-28">
      <div className="max-w-3xl space-y-6">
        <h1 className="text-4xl/tight font-semibold tracking-tight md:text-5xl/tight">
          {page.title}
        </h1>
        <p className="text-lg/8 font-medium text-foreground">{page.heading}</p>
        <p className="text-base/7 text-muted-foreground">{page.intro}</p>
      </div>

      <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
        <article className="rounded-lg bg-card p-8">
          <h2 className="mb-6 text-lg font-semibold">{page.focusTitle}</h2>
          <ul className="space-y-4 text-sm/6 text-muted-foreground">
            {page.focusItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </article>

        <article className="rounded-lg bg-card p-8">
          <h2 className="mb-6 text-lg font-semibold">{page.stackTitle}</h2>
          <ul className="space-y-4 text-sm/6 text-muted-foreground">
            {page.stackItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </article>

        <aside className="flex flex-col justify-between rounded-lg bg-card p-8 md:col-span-2 lg:col-span-1">
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">{page.nextTitle}</h2>
            <p className="text-sm/6 text-muted-foreground">{page.nextBody}</p>
          </div>
          <Button asChild className="mt-8 w-full">
            <Link href={`/${lang}/contact/`}>
              {page.cta}
              <UiIcon icon={ArrowRight} />
            </Link>
          </Button>
        </aside>
      </div>
    </section>
  );
}

export async function generateMetadata(
  props: PageProps<"/[lang]/about">
): Promise<Metadata> {
  const { lang } = await props.params;
  const page = copy[lang as keyof typeof copy];

  return {
    title: page.title,
    description: page.description,
    alternates: {
      canonical: `/${lang}/about/`,
      languages: buildLanguageAlternates(
        supportedLangs,
        (supportedLang) => `/${supportedLang}/about/`
      ),
    },
    openGraph: {
      title: page.title,
      description: page.description,
      type: "website",
      url: `https://www.pohvii.cloud/${lang}/about/`,
    },
  };
}

export function generateStaticParams() {
  return supportedLangs.map((lang) => ({ lang }));
}
