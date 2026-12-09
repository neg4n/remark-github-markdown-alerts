---
"remark-github-markdown-alerts": minor
---

Render the full alert body in `html` mode, which is also the default mode. It used to output only the plain text of each paragraph. Bold, emphasis, inline code, links and inline HTML now keep their markup, and lists, code blocks, nested blockquotes and tables are no longer dropped. The body is the same as in `component` mode, and the wrapper around it is unchanged.

Two more things change in that mode. Paragraphs of a body are no longer separated by a newline and four spaces. Raw HTML written inside a body is emitted as HTML, as it is in a plain blockquote, where it used to be escaped.

`processBlockquote` and `processBlockquoteAsHtml` take an optional list of definitions, so reference links in the body resolve.
