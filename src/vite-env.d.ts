/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_TURNSTILE_SITE_KEY?: string;
  readonly VITE_EXPLORE_CONCEPT_DEMO?: string;
  readonly VITE_TOOLS_CONCEPT_DEMO?: string;
}

declare module "*.svg" {
  const src: string;
  export default src;
}
declare module "*.png" {
  const src: string;
  export default src;
}
