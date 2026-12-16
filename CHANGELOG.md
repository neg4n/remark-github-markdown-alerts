# remark-github-markdown-alerts

## 1.3.0

### Minor Changes

- 13819fb: Render the full alert body in `html` mode, which is also the default mode. It used to output only the plain text of each paragraph. Bold, emphasis, inline code, links and inline HTML now keep their markup, and lists, code blocks, nested blockquotes and tables are no longer dropped. The body is the same as in `component` mode, and the wrapper around it is unchanged.
  
  Two more things change in that mode. Paragraphs of a body are no longer separated by a newline and four spaces. Raw HTML written inside a body is emitted as HTML, as it is in a plain blockquote, where it used to be escaped.
  
  `processBlockquote` and `processBlockquoteAsHtml` take an optional list of definitions, so reference links in the body resolve.

### Patch Changes

- d957d3c: Update the README and the license notice in the package. The README has badges, install commands for npm, pnpm, yarn and bun, and a contributors section. The copyright holder is now Igor Klepacki, trading as Enfour Digital.

## 1.2.3

### Patch Changes

- 0b33bb1: Fix the alert body. The space before inline markup is kept, so `> is **bold**` no longer renders as `is<strong>bold</strong>`. The declaration line is removed from the body when the alert has a custom title or a body of several lines, where `[!NOTE]` and the title used to stay in it. A title without content no longer repeats as the body, and a hard break after the declaration no longer starts the body.
- 7f0d78a: Raise the minimum versions of `hast-util-from-html`, `hast-util-to-html`, `hastscript` and `unist-util-visit`, and build with rolldown. Rendered output and the public API are unchanged. The exported object types are now interfaces, and the type declarations no longer import `type-fest`, so the option types resolve without it installed.

## 1.2.2 (2025-10-10)

[Compare changes](https://github.com/neg4n/remark-github-markdown-alerts/compare/v1.2.1...v1.2.2)

### Bug Fixes

* remove postinstall script due to npm error ([48aecd6](https://github.com/neg4n/remark-github-markdown-alerts/commit/48aecd660d57961f5313c6673eaeed35be96224a))

## 1.2.1 (2025-06-27)

[Compare changes](https://github.com/neg4n/remark-github-markdown-alerts/compare/v1.2.0...v1.2.1)

### Bug Fixes

* resolve svg being invalidly set as raw nodes ([a46f58b](https://github.com/neg4n/remark-github-markdown-alerts/commit/a46f58b3d075c819966474868f12e8465460b9c2))

## 1.2.0 (2025-06-26)

[Compare changes](https://github.com/neg4n/remark-github-markdown-alerts/compare/v1.1.1...v1.2.0)

### Bug Fixes

* resolve invalid typings issue ([1ba0734](https://github.com/neg4n/remark-github-markdown-alerts/commit/1ba0734921c7d52b7c8a7311b8a34e0673cad26a))

### Features

* rewrite the ast building using unified utils ([b1a9b58](https://github.com/neg4n/remark-github-markdown-alerts/commit/b1a9b5802fe7109cf840a4210542d20024f0a117))

## 1.1.1 (2025-06-26)

[Compare changes](https://github.com/neg4n/remark-github-markdown-alerts/compare/v1.1.0...v1.1.1)

### Bug Fixes

* proper assign of html custom icon node ([1d9d832](https://github.com/neg4n/remark-github-markdown-alerts/commit/1d9d83284730155fd1484028d7ab708d7ebf4609))

## 1.1.0 (2025-06-26)

[Compare changes](https://github.com/neg4n/remark-github-markdown-alerts/compare/v1.0.0...v1.1.0)

### Features

* introduce rendering modes ([f79ad48](https://github.com/neg4n/remark-github-markdown-alerts/commit/f79ad48a63eb743d2600e3658c8d82012a96fab6))

## 1.0.0 (2025-06-25)

### Bug Fixes

* add missing typings in tsconfig ([77c0973](https://github.com/neg4n/remark-github-markdown-alerts/commit/77c0973045bfa4abc305af354116fe725fa31f4a))
* coverage reporting ([e35d676](https://github.com/neg4n/remark-github-markdown-alerts/commit/e35d676872f794131ebbc5b49bd6acdab38f6fbf))
* invalid pnpm-lock ([6a703b5](https://github.com/neg4n/remark-github-markdown-alerts/commit/6a703b5a9fb7b10ccc69b533e6bcd65a933c4e8f))

### Features

* initialize the library ([938ebea](https://github.com/neg4n/remark-github-markdown-alerts/commit/938ebeac83df346ec87bcdd088e97ef2b882320a))
