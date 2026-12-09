---
"remark-github-markdown-alerts": patch
---

Fix the alert body. The space before inline markup is kept, so `> is **bold**` no longer renders as `is<strong>bold</strong>`. The declaration line is removed from the body when the alert has a custom title or a body of several lines, where `[!NOTE]` and the title used to stay in it. A title without content no longer repeats as the body, and a hard break after the declaration no longer starts the body.
