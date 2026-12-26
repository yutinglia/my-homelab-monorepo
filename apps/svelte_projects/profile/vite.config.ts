import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { paraglideVitePlugin } from '@inlang/paraglide-js';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [
        tailwindcss(),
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
    ]
});