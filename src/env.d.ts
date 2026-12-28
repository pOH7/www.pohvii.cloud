import type Lenis from "lenis";

declare global {
  const __GISCUS_REPO__: string;
  const __GISCUS_REPO_ID__: string;
  const __GISCUS_CATEGORY__: string;
  const __GISCUS_CATEGORY_ID__: string;

  interface Window {
    __pohviiLenis?: Lenis;
  }
}
