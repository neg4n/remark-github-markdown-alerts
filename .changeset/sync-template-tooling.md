---
"remark-github-markdown-alerts": patch
---

Raise the minimum versions of `hast-util-from-html`, `hast-util-to-html`, `hastscript` and `unist-util-visit`, and build with rolldown. Rendered output and the public API are unchanged. The exported object types are now interfaces, and the type declarations no longer import `type-fest`, so the option types resolve without it installed.
