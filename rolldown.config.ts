import type { RolldownOptions } from 'rolldown'
import { defineConfig } from 'rolldown'
import { dts } from 'rolldown-plugin-dts'

const shared = {
  input: 'src/index.ts',
  external: (id: string) => !id.startsWith('.') && !id.startsWith('/') && !id.includes('src/'),
  platform: 'neutral',
  tsconfig: './tsconfig.build.json',
  transform: { target: 'es2022' },
} satisfies RolldownOptions

// src/ is not published, so the maps keep the mappings and leave the source text out.
const sourcemap = { sourcemap: true, sourcemapExcludeSources: true } as const

export default defineConfig([
  {
    ...shared,
    output: [
      { file: 'dist/index.esm.js', format: 'esm', ...sourcemap },
      {
        file: 'dist/index.cjs',
        format: 'cjs',
        ...sourcemap,
        exports: 'auto',
        strict: true,
        generatedCode: { symbols: false },
      },
    ],
  },
  {
    ...shared,
    output: {
      file: 'dist/index.esm.min.js',
      format: 'esm',
      ...sourcemap,
      minify: { mangleProps: { include: /^_/u } },
    },
  },
  {
    ...shared,
    output: { dir: 'dist' },
    plugins: [dts({ dtsOnly: true, sourcemap: false, tsconfig: './tsconfig.build.json' })],
  },
])
