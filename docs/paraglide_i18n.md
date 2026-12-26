# Paraglide JS in SvelteKit 3

The entry and profile sites share one [inlang project](../apps/svelte_projects/project.inlang/settings.json). Keep message keys in [English](../apps/svelte_projects/messages/en.json) and [Traditional Chinese](../apps/svelte_projects/messages/zh-hant.json) in sync. Each app compiles its own messages, runtime and TypeScript declarations into `src/lib/paraglide/`. Git ignores these generated files.

## Generate and check translations

Use Node.js 22.17 or newer and pnpm 11. Run these commands from `apps/svelte_projects/` after cloning the repository or changing messages.

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm build
```

For each app, `pnpm check` runs `generate:i18n` before `svelte-kit sync` and `svelte-check`. This works on a fresh checkout without starting a dev server. The Vite plugin also compiles messages during development and production builds.

Both apps use TypeScript 7.1 with [svelte-check's experimental TypeScript 7 support](https://github.com/sveltejs/language-tools/tree/master/packages/svelte-check#typescript-7-experimental). Each app's `tsconfig.json` registers `@sveltejs/ts-content-mapper` for both its own components and `../shared/src/`. Keep explicit types on hook and route exports in TypeScript files.

## Vite configuration

Both [entry](../apps/svelte_projects/entry/vite.config.ts) and [profile](../apps/svelte_projects/profile/vite.config.ts) configure SvelteKit and Paraglide in `vite.config.ts`. Keep the project path, output directory, locale strategy and declaration settings in sync with each app's `generate:i18n` script.

```ts
sveltekit({
    preprocess: vitePreprocess(),
    adapter: adapter(),
    paths: { relative: false },
    prerender: { handleHttpError: 'warn' }
}),
paraglideVitePlugin({
    project: '../project.inlang',
    outdir: './src/lib/paraglide',
    emitTsDeclarations: true,
    strategy: ['url', 'cookie', 'baseLocale']
})
```

Both sites use the static adapter. Setting `paths.relative` to `false` keeps asset URLs rooted at `/_app/` even when someone visits a URL with a trailing slash such as `/zh-hant/`.

## Routing and language selection

Paraglide checks the URL first, then the cookie, then the base locale. English uses unprefixed paths. Traditional Chinese uses the `/zh-hant` prefix.

| Site | English | Traditional Chinese |
| --- | --- | --- |
| Entry home | `/` | `/zh-hant` |
| Entry projects | `/projects` | `/zh-hant/projects` |
| Profile home | `/` | `/zh-hant` |

Each app maps `#lib/*` to `./src/lib/*` in `package.json`. Use explicit file extensions for generated modules. Both hook types come from `@sveltejs/kit/hooks`.

- In `src/hooks.ts`, the universal `reroute` hook removes the locale prefix for route matching. For example, both projects URLs use `src/routes/projects/+page.svelte`.
- In `src/hooks.server.ts`, `handle` passes the request through `paraglideMiddleware` from `#lib/paraglide/server.js`. SvelteKit 3 makes `event.request` read-only, so the hook passes `{ ...event, request }` to `resolve`. During rendering, `transformPageChunk` replaces `%lang%` and `%dir%` in `src/app.html` with the locale and its text direction.

```ts
// src/hooks.ts
import type { Reroute } from '@sveltejs/kit/hooks';
import { deLocalizeUrl } from '#lib/paraglide/runtime.js';

export const reroute: Reroute = (request) => deLocalizeUrl(request.url).pathname;
```

## Links and the language switcher

The root layouts load global styles and render their children. Each page builds language links for its current path and uses the URL returned by `localizeHref` directly.

```svelte
<script lang="ts">
    import { page } from "$app/state";
    import * as m from "#lib/paraglide/messages.js";
    import { locales, localizeHref } from "#lib/paraglide/runtime.js";

    const localeOptions = $derived(
        locales.map((locale) => ({
            locale,
            href: localizeHref(page.url.pathname, { locale }),
            label: locale === "en" ? m.lang_en() : m.lang_zh_hant(),
        })),
    );
</script>
```

Entry passes these options to [SiteHeader](../apps/svelte_projects/shared/src/components/SiteHeader.svelte), which renders the shared [LocaleSwitcher](../apps/svelte_projects/shared/src/components/LocaleSwitcher.svelte). [Profile](../apps/svelte_projects/profile/src/routes/+page.svelte) renders its own language navigation. Both use `getLocale()` to mark the current language with `aria-current` and `data-sveltekit-reload` to load the selected language as a full page.

Entry also uses `localizeHref("/projects")` for internal navigation and `localizeHref("https://profile.yutinglia.com")` for the profile link. The absolute URL carries the selected language across subdomains, so a visitor reading Traditional Chinese lands on the profile site's `/zh-hant` page.

## Static hosting

Both apps set `prerender = true` in `src/routes/+layout.ts`. Keep the language links in the rendered HTML so the prerender crawler can discover both languages.

- The [entry](../apps/svelte_projects/entry/Dockerfile) and [profile](../apps/svelte_projects/profile/Dockerfile) Docker builds copy `project.inlang/` and `messages/` from the workspace root before running Vite.
- The [nginx configuration](../apps/svelte_projects/shared/nginx/default.conf.template) serves `zh-hant.html` for both `/zh-hant` and `/zh-hant/`. It caches hashed assets under `/_app/immutable/`.
