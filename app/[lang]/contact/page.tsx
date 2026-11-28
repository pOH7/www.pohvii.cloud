import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "reicon-react/icons/ArrowRight";
import { Envelope } from "reicon-react/icons/Envelope";

import { GitHubIcon, LinkedInIcon, XIcon } from "@/components/social-icons";
import { Button } from "@/components/ui/button";
import { UiIcon } from "@/components/ui/icon";
import { supportedLangs, type SupportedLang } from "@/lib/i18n";
import { buildLanguageAlternates } from "@/lib/seo";

const links = {
  email: "mailto:pOHVII@gmail.com",
  github: "https://github.com/pOH7",
  x: "https://x.com/pOHVII",
  linkedin: "https://www.linkedin.com/in/léon-zhang/",
} as const;

type ContactChannel = {
  label: string;
  href: string;
  icon: "mail" | "github" | "x" | "linkedin";
};

type ContactCopy = {
  title: string;
  description: string;
  heading: string;
  intro: string;
  responseTitle: string;
  responseItems: string[];
  channelsTitle: string;
  channelsItems: ContactChannel[];
  cta: string;
};

const copy: Record<SupportedLang, ContactCopy> = {
  en: {
    title: "Contact",
    description:
      "Reach out to Léon Zhang for article feedback, collaboration ideas, or project questions.",
    heading: "Start a conversation.",
    intro:
      "The fastest way to reach me is email. I also keep public profiles on GitHub, X, and LinkedIn for lightweight updates and follow-up conversations.",
    responseTitle: "What to send",
    responseItems: [
      "Feedback on a blog post.",
      "A technical question about the site or a post.",
      "A collaboration or consulting inquiry.",
    ],
    channelsTitle: "Where to find me",
    channelsItems: [
      { label: "Email", href: links.email, icon: "mail" },
      { label: "GitHub", href: links.github, icon: "github" },
      { label: "X", href: links.x, icon: "x" },
      { label: "LinkedIn", href: links.linkedin, icon: "linkedin" },
    ],
    cta: "Send email",
  },
  zh: {
    title: "联系",
    description:
      "如果你想就文章反馈、合作想法或项目问题联系 Léon Zhang，可以从这里开始。",
    heading: "欢迎直接交流。",
    intro:
      "最快的方式是发邮件。我也在 GitHub、X 和 LinkedIn 上保留了公开资料，方便轻量沟通和后续联系。",
    responseTitle: "可以发送什么",
    responseItems: [
      "对文章的反馈。",
      "关于站点或某篇内容的技术问题。",
      "合作或咨询类需求。",
    ],
    channelsTitle: "可以找到我的地方",
    channelsItems: [
      { label: "邮箱", href: links.email, icon: "mail" },
      { label: "GitHub", href: links.github, icon: "github" },
      { label: "X", href: links.x, icon: "x" },
      { label: "LinkedIn", href: links.linkedin, icon: "linkedin" },
    ],
    cta: "发送邮件",
  },
} as const;

export default async function ContactPage(props: PageProps<"/[lang]/contact">) {
  const { lang } = await props.params;
  const page = copy[lang as SupportedLang];

  function renderChannelIcon(icon: ContactChannel["icon"]) {
    if (icon === "mail") {
      return <UiIcon icon={Envelope} className="text-foreground" />;
    }

    const BrandIcon =
      icon === "github" ? GitHubIcon : icon === "x" ? XIcon : LinkedInIcon;

    return (
      <span
        aria-hidden="true"
        className="inline-flex size-6 shrink-0 items-center justify-center text-foreground"
      >
        <BrandIcon className="size-[18px]" />
      </span>
    );
  }

  return (
    <section className="mx-auto w-full max-w-5xl space-y-20 px-6 py-20 md:px-8 md:py-28">
      <div className="max-w-3xl space-y-6">
        <h1 className="text-4xl/tight font-semibold tracking-tight md:text-5xl/tight">
          {page.title}
        </h1>
        <p className="text-lg/8 font-medium text-foreground">{page.heading}</p>
        <p className="text-base/7 text-muted-foreground">{page.intro}</p>
      </div>

      <div className="grid gap-16 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-start">
        <article className="space-y-6">
          <h2 className="text-lg font-semibold">{page.responseTitle}</h2>
          <ul className="space-y-4 text-sm/6 text-muted-foreground">
            {page.responseItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <Button asChild className="mt-4">
            <Link href={links.email}>
              {page.cta}
              <UiIcon icon={ArrowRight} />
            </Link>
          </Button>
        </article>

        <article className="space-y-6">
          <h2 className="text-lg font-semibold">{page.channelsTitle}</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            {page.channelsItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="group flex flex-col gap-3 rounded-lg bg-card p-6 no-underline transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <div className="flex items-center gap-2">
                  {renderChannelIcon(item.icon)}
                  <span className="text-base font-semibold text-foreground">
                    {item.label}
                  </span>
                </div>
                <p className="text-sm break-all text-muted-foreground">
                  {item.href.replace("mailto:", "")}
                </p>
              </Link>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}

export async function generateMetadata(
  props: PageProps<"/[lang]/contact">
): Promise<Metadata> {
  const { lang } = await props.params;
  const page = copy[lang as SupportedLang];

  return {
    title: page.title,
    description: page.description,
    alternates: {
      canonical: `/${lang}/contact/`,
      languages: buildLanguageAlternates(
        supportedLangs,
        (supportedLang) => `/${supportedLang}/contact/`
      ),
    },
    openGraph: {
      title: page.title,
      description: page.description,
      type: "website",
      url: `https://www.pohvii.cloud/${lang}/contact/`,
    },
  };
}

export function generateStaticParams() {
  return supportedLangs.map((lang) => ({ lang }));
}
