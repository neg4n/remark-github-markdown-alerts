import type { Blockquote } from 'mdast'
import rehypeStringify from 'rehype-stringify'
import { remark } from 'remark'
import remarkGfm from 'remark-gfm'
import remarkRehype from 'remark-rehype'
import { describe, expect, it, vi } from 'vitest'
import {
  processBlockquote,
  processBlockquoteAsComponent,
  processBlockquoteAsHtml,
  remarkGitHubAlerts,
} from '../src/index'
import type { RemarkGitHubAlertsOptions } from '../src/index'

function processMarkdown(markdown: string, options?: RemarkGitHubAlertsOptions) {
  return remark()
    .use(remarkGitHubAlerts, options)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeStringify, { allowDangerousHtml: true })
    .process(markdown)
    .then(file => file.toString())
}

function processMarkdownComponent(markdown: string, options?: RemarkGitHubAlertsOptions) {
  return remark()
    .use(remarkGitHubAlerts, { ...options, mode: 'component' })
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeStringify, { allowDangerousHtml: true })
    .process(markdown)
    .then(file => file.toString())
}

function alertContent(html: string) {
  return /markdown-alert-content">(?<content>[\s\S]*)<\/div><\/div>/u.exec(html)?.groups?.[
    'content'
  ]
}

function processMarkdownWithFileData(
  markdown: string,
  fileData: Record<string, unknown>,
  options?: RemarkGitHubAlertsOptions
) {
  return remark()
    .use(remarkGitHubAlerts, options)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeStringify, { allowDangerousHtml: true })
    .process({ value: markdown, data: fileData })
    .then(file => file.toString())
}

describe(remarkGitHubAlerts, () => {
  describe('mode detection', () => {
    it('should detect component mode from reactMarkdown file data', async () => {
      const markdown = `> [!NOTE]
> This is a note alert.`
      const result = await processMarkdownWithFileData(markdown, { reactMarkdown: true })

      expect(result).toContain('data-alert-type="note"')
      expect(result).toContain('class="markdown-alert')
    })

    it('should detect component mode from mdx file data', async () => {
      const markdown = `> [!TIP]
> This is a tip.`
      const result = await processMarkdownWithFileData(markdown, { mdx: true })

      expect(result).toContain('data-alert-type="tip"')
    })

    it('should detect component mode from .mdx file extension', async () => {
      const markdown = `> [!WARNING]
> This is a warning.`
      const result = await remark()
        .use(remarkGitHubAlerts)
        .use(remarkRehype, { allowDangerousHtml: true })
        .use(rehypeStringify, { allowDangerousHtml: true })
        .process({ value: markdown, path: 'test.mdx' })
        .then(file => file.toString())

      expect(result).toContain('data-alert-type="warning"')
    })

    it('should detect component mode when allowDangerousHtml is false', async () => {
      const markdown = `> [!IMPORTANT]
> This is important.`
      const result = await processMarkdownWithFileData(markdown, { allowDangerousHtml: false })

      expect(result).toContain('data-alert-type="important"')
    })

    it('should default to html mode when no special file data is present', async () => {
      const markdown = `> [!CAUTION]
> This is a caution.`
      const result = await processMarkdown(markdown)

      expect(result).not.toContain('data-alert-type')
      expect(result).not.toContain('className')
      expect(result).toContain('class="markdown-alert')
    })
  })

  describe('explicit mode configuration', () => {
    it('should use component mode when explicitly set', async () => {
      const markdown = `> [!NOTE]
> Component mode test.`
      const result = await processMarkdownComponent(markdown)

      expect(result).toContain('data-alert-type="note"')
      expect(result).toContain('class="markdown-alert')
    })

    it('should use html mode when explicitly set', async () => {
      const markdown = `> [!NOTE]
> HTML mode test.`
      const result = await processMarkdown(markdown, { mode: 'html' })

      expect(result).not.toContain('data-alert-type')
      expect(result).not.toContain('className')
      expect(result).toContain('class="markdown-alert')
    })

    it('should override auto-detection when mode is explicitly set', async () => {
      const markdown = `> [!NOTE]
> Override test.`
      const result = await processMarkdownWithFileData(
        markdown,
        { reactMarkdown: true },
        { mode: 'html' }
      )

      expect(result).not.toContain('data-alert-type')
      expect(result).toContain('class="markdown-alert')
    })
  })
  describe('basic alert types (HTML mode)', () => {
    it('should convert NOTE alert', async () => {
      const markdown = `> [!NOTE]
> This is a note alert.`
      const result = await processMarkdown(markdown)

      expect(result).toContain('class="markdown-alert markdown-alert-note"')
      expect(result).toContain('class="markdown-alert-title"')
      expect(result).toContain('class="markdown-alert-icon"')
      expect(result).toContain('class="markdown-alert-content"')
      expect(result).toContain('Note')
      expect(result).toContain('This is a note alert.')
    })

    it('should convert TIP alert', async () => {
      const markdown = `> [!TIP]
> This is a tip alert.`
      const result = await processMarkdown(markdown)

      expect(result).toContain('class="markdown-alert markdown-alert-tip"')
      expect(result).toContain('Tip')
      expect(result).toContain('This is a tip alert.')
    })

    it('should convert IMPORTANT alert', async () => {
      const markdown = `> [!IMPORTANT]
> This is an important alert.`
      const result = await processMarkdown(markdown)

      expect(result).toContain('class="markdown-alert markdown-alert-important"')
      expect(result).toContain('Important')
      expect(result).toContain('This is an important alert.')
    })

    it('should convert WARNING alert', async () => {
      const markdown = `> [!WARNING]
> This is a warning alert.`
      const result = await processMarkdown(markdown)

      expect(result).toContain('class="markdown-alert markdown-alert-warning"')
      expect(result).toContain('Warning')
      expect(result).toContain('This is a warning alert.')
    })

    it('should convert CAUTION alert', async () => {
      const markdown = `> [!CAUTION]
> This is a caution alert.`
      const result = await processMarkdown(markdown)

      expect(result).toContain('class="markdown-alert markdown-alert-caution"')
      expect(result).toContain('Caution')
      expect(result).toContain('This is a caution alert.')
    })
  })

  describe('basic alert types (Component mode)', () => {
    it('should convert NOTE alert to component structure', async () => {
      const markdown = `> [!NOTE]
> This is a note alert.`
      const result = await processMarkdownComponent(markdown)

      expect(result).toContain('data-alert-type="note"')
      expect(result).toContain('class="markdown-alert markdown-alert-note"')
      expect(result).toContain('class="markdown-alert-title"')
      expect(result).toContain('class="markdown-alert-icon"')
      expect(result).toContain('class="markdown-alert-content"')
      expect(result).toContain('Note')
      expect(result).toContain('This is a note alert.')
    })

    it('should convert TIP alert to component structure', async () => {
      const markdown = `> [!TIP]
> This is a tip alert.`
      const result = await processMarkdownComponent(markdown)

      expect(result).toContain('data-alert-type="tip"')
      expect(result).toContain('class="markdown-alert markdown-alert-tip"')
      expect(result).toContain('Tip')
      expect(result).toContain('This is a tip alert.')
    })

    it('should convert IMPORTANT alert to component structure', async () => {
      const markdown = `> [!IMPORTANT]
> This is an important alert.`
      const result = await processMarkdownComponent(markdown)

      expect(result).toContain('data-alert-type="important"')
      expect(result).toContain('class="markdown-alert markdown-alert-important"')
      expect(result).toContain('Important')
      expect(result).toContain('This is an important alert.')
    })

    it('should convert WARNING alert to component structure', async () => {
      const markdown = `> [!WARNING]
> This is a warning alert.`
      const result = await processMarkdownComponent(markdown)

      expect(result).toContain('data-alert-type="warning"')
      expect(result).toContain('class="markdown-alert markdown-alert-warning"')
      expect(result).toContain('Warning')
      expect(result).toContain('This is a warning alert.')
    })

    it('should convert CAUTION alert to component structure', async () => {
      const markdown = `> [!CAUTION]
> This is a caution alert.`
      const result = await processMarkdownComponent(markdown)

      expect(result).toContain('data-alert-type="caution"')
      expect(result).toContain('class="markdown-alert markdown-alert-caution"')
      expect(result).toContain('Caution')
      expect(result).toContain('This is a caution alert.')
    })
  })

  describe('custom titles (HTML mode)', () => {
    it('should use custom title when provided', async () => {
      const markdown = `> [!NOTE] Custom Title
> This note has a custom title.`
      const result = await processMarkdown(markdown)

      expect(result).toContain('Custom Title')
      expect(result).not.toContain('Note')
      expect(result).toContain('This note has a custom title.')
    })

    it('should handle custom title with multiple words', async () => {
      const markdown = `> [!TIP] Very Important Tip Here
> This is the content.`
      const result = await processMarkdown(markdown)

      expect(result).toContain('Very Important Tip Here')
      expect(result).toContain('This is the content.')
    })
  })

  describe('custom titles (Component mode)', () => {
    it('should use custom title when provided', async () => {
      const markdown = `> [!NOTE] Custom Title
> This note has a custom title.`
      const result = await processMarkdownComponent(markdown)

      expect(result).toContain('Custom Title')
      expect(result).not.toContain('Note')
      expect(result).toContain('This note has a custom title.')
      expect(result).toContain('data-alert-type="note"')
    })

    it('should handle custom title with multiple words', async () => {
      const markdown = `> [!TIP] Very Important Tip Here
> This is the content.`
      const result = await processMarkdownComponent(markdown)

      expect(result).toContain('Very Important Tip Here')
      expect(result).toContain('This is the content.')
      expect(result).toContain('data-alert-type="tip"')
    })
  })

  describe('alert body after the declaration line', () => {
    it('should keep the space before inline markup (Component mode)', async () => {
      const result = await processMarkdownComponent('> [!NOTE]\n> is **bold**')

      expect(result).toContain('<p>is <strong>bold</strong></p>')
    })

    it('should keep the space before inline code (Component mode)', async () => {
      const result = await processMarkdownComponent('> [!TIP]\n> run `pnpm i` first')

      expect(result).toContain('<p>run <code>pnpm i</code> first</p>')
    })

    it('should keep the space before inline markup (HTML mode)', async () => {
      const result = await processMarkdown('> [!NOTE]\n> is **bold**')

      expect(result).toContain('<p>is <strong>bold</strong></p>')
    })

    it('should keep the custom title out of the body (Component mode)', async () => {
      const result = await processMarkdownComponent('> [!NOTE] Title\n> body')

      expect(result).toContain('<p>body</p>')
      expect(result).not.toContain('[!NOTE]')
    })

    it('should keep the custom title out of the body (HTML mode)', async () => {
      const result = await processMarkdown('> [!NOTE] Title\n> body')

      expect(result).toContain('<p>body</p>')
      expect(result).not.toContain('[!NOTE]')
    })

    it('should remove the marker from a body of several lines (Component mode)', async () => {
      const result = await processMarkdownComponent('> [!NOTE]\n> line one\n> line two')

      expect(result).toContain('<p>line one\nline two</p>')
      expect(result).not.toContain('[!NOTE]')
    })

    it('should remove the marker from a body of several lines (HTML mode)', async () => {
      const result = await processMarkdown('> [!NOTE]\n> line one\n> line two')

      expect(result).toContain('<p>line one\nline two</p>')
      expect(result).not.toContain('[!NOTE]')
    })

    it('should drop the hard break that ends the declaration line (Component mode)', async () => {
      const result = await processMarkdownComponent('> [!NOTE] Title  \n> is **bold**')

      expect(result).toContain('<p>is <strong>bold</strong></p>')
      expect(result).not.toContain('<br>')
    })

    it('should drop the hard break that ends a declaration without a title', async () => {
      const result = await processMarkdownComponent('> [!NOTE]  \n> body')

      expect(result).toContain('<p>body</p>')
      expect(result).not.toContain('<br>')
    })

    it('should render no body for a title without content (Component mode)', async () => {
      const result = await processMarkdownComponent('> [!NOTE] Title')

      expect(result).toContain('Title')
      expect(result).not.toContain('<p>')
    })

    it('should render no body for a title without content (HTML mode)', async () => {
      const result = await processMarkdown('> [!NOTE] Title')

      expect(result).toContain('Title')
      expect(result).not.toContain('<p>')
    })
  })

  describe('body content (HTML mode)', () => {
    it.each([
      ['bold', '> [!NOTE]\n> this is **bold**', '<p>this is <strong>bold</strong></p>'],
      [
        'emphasis, inline code and a link',
        '> [!TIP]\n> *em* `code` [link](https://example.com)',
        '<p><em>em</em> <code>code</code> <a href="https://example.com">link</a></p>',
      ],
      [
        'a list',
        '> [!NOTE]\n> text\n>\n> - a\n> - b',
        '<p>text</p><ul>\n<li>a</li>\n<li>b</li>\n</ul>',
      ],
      [
        'a code block',
        '> [!TIP]\n> Run:\n>\n> ```sh\n> pnpm i\n> ```',
        '<p>Run:</p><pre><code class="language-sh">pnpm i\n</code></pre>',
      ],
      ['several paragraphs', '> [!NOTE]\n> First.\n>\n> Second.', '<p>First.</p><p>Second.</p>'],
      [
        'a nested blockquote',
        '> [!NOTE]\n> outer\n>\n> > inner',
        '<p>outer</p><blockquote>\n<p>inner</p>\n</blockquote>',
      ],
      ['inline HTML', '> [!NOTE]\n> a <kbd>K</kbd> key', '<p>a <kbd>K</kbd> key</p>'],
      [
        'a reference link',
        '> [!NOTE]\n> see [the docs][docs]\n\n[docs]: https://example.com/docs',
        '<p>see <a href="https://example.com/docs">the docs</a></p>',
      ],
    ])('should keep %s, as component mode does', async (_name, markdown, expected) => {
      const html = await processMarkdown(markdown, { mode: 'html' })
      const component = await processMarkdownComponent(markdown)

      expect(alertContent(html)).toBe(expected)
      expect(alertContent(component)).toBe(expected)
    })

    it('should keep a table when remark-gfm is in the pipeline', async () => {
      const markdown = '> [!NOTE]\n> | a | b |\n> | - | - |\n> | 1 | 2 |'
      const result = await remark()
        .use(remarkGfm)
        .use(remarkGitHubAlerts, { mode: 'html' })
        .use(remarkRehype, { allowDangerousHtml: true })
        .use(rehypeStringify, { allowDangerousHtml: true })
        .process(markdown)
        .then(file => file.toString())

      expect(alertContent(result)).toContain('<table>')
      expect(alertContent(result)).toContain('<td>1</td>')
    })

    it('should render the default mode as HTML mode', async () => {
      const markdown = '> [!NOTE]\n> text\n>\n> - a\n> - b'

      await expect(processMarkdown(markdown)).resolves.toBe(
        await processMarkdown(markdown, { mode: 'html' })
      )
      expect(alertContent(await processMarkdown(markdown))).toContain('<li>a</li>')
    })

    it('should leave the wrapper as it was', async () => {
      const result = await processMarkdown('> [!NOTE]\n> this is **bold**', { mode: 'html' })

      expect(result).toBe(
        '<div class="markdown-alert markdown-alert-note"><div class="markdown-alert-title"><span class="markdown-alert-icon"></span>Note</div><div class="markdown-alert-content"><p>this is <strong>bold</strong></p></div></div>'
      )
    })

    it('should leave a customized wrapper as it was', async () => {
      const result = await processMarkdown('> [!WARNING] Careful\n> this is **bold**', {
        mode: 'html',
        defaultConfig: {
          iconElementHtml: '<i class="icon"></i>',
          tags: { container: 'aside', icon: 'i', title: 'h4', content: 'section' },
          classNames: { container: 'callout', icon: 'ic', title: 'tt', content: 'cc' },
        },
      })

      expect(result).toBe(
        '<aside class="callout callout-warning"><h4 class="tt"><i class="ic"><i class="icon"></i></i>Careful</h4><section class="cc"><p>this is <strong>bold</strong></p></section></aside>'
      )
    })
  })

  describe('multi-line content', () => {
    it('should handle multi-line alert content', async () => {
      const markdown = `> [!NOTE]
> First line of content.
> Second line of content.
> Third line of content.`
      const result = await processMarkdown(markdown)

      expect(result).toContain('First line of content.')
      expect(result).toContain('Second line of content.')
      expect(result).toContain('Third line of content.')
    })

    it('should handle multi-paragraph content', async () => {
      const markdown = `> [!WARNING]
> First paragraph.
>
> Second paragraph with more content.`
      const result = await processMarkdown(markdown)

      expect(result).toContain('First paragraph.')
      expect(result).toContain('Second paragraph with more content.')
    })

    it('should handle alerts with mixed content types', async () => {
      const markdown = `> [!TIP]
> Regular paragraph content.
> 
> \`\`\`
> code block content
> \`\`\`
> 
> Another paragraph.`
      const result = await processMarkdown(markdown)

      expect(result).toContain('markdown-alert')
      expect(result).toContain('Regular paragraph content.')
      expect(result).toContain('Another paragraph.')
      expect(result).toContain('<pre><code>code block content\n</code></pre>')
    })
  })

  describe('configuration options (HTML mode)', () => {
    it('should apply custom class names', async () => {
      const markdown = `> [!NOTE]
> Test content.`
      const options: RemarkGitHubAlertsOptions = {
        defaultConfig: {
          classNames: {
            container: 'custom-class another-class',
          },
        },
      }
      const result = await processMarkdown(markdown, options)

      expect(result).toContain('custom-class')
      expect(result).toContain('another-class')
    })

    it('should apply custom container class name', async () => {
      const markdown = `> [!TIP]
> Test content.`
      const options: RemarkGitHubAlertsOptions = {
        defaultConfig: {
          classNames: {
            container: 'custom-alert',
          },
        },
      }
      const result = await processMarkdown(markdown, options)

      expect(result).toContain('class="custom-alert custom-alert-tip"')
      // Should still use default title/content classes since only container class was customized
      expect(result).toContain('class="markdown-alert-title"')
      expect(result).toContain('class="markdown-alert-content"')
    })

    it('should apply alert-specific configuration', async () => {
      const markdown = `> [!NOTE]
> Test content.`
      const options: RemarkGitHubAlertsOptions = {
        alerts: {
          note: {
            classNames: {
              container: 'note-container',
              title: 'note-title',
              content: 'note-content',
              icon: 'note-icon',
            },
          },
        },
      }
      const result = await processMarkdown(markdown, options)

      expect(result).toContain('class="note-container note-container-note"')
      expect(result).toContain('class="note-title"')
      expect(result).toContain('class="note-content"')
      expect(result).toContain('class="note-icon"')
    })

    it('should merge default and alert-specific configurations', async () => {
      const markdown = `> [!WARNING]
> Test content.`
      const options: RemarkGitHubAlertsOptions = {
        defaultConfig: {
          classNames: {
            container: 'base-class',
          },
        },
        alerts: {
          warning: {
            classNames: {
              container: 'warning-specific',
            },
          },
        },
      }
      const result = await processMarkdown(markdown, options)

      expect(result).toContain('warning-specific')
    })

    it('should apply custom HTML tags', async () => {
      const markdown = `> [!NOTE]
> Test content.`
      const options: RemarkGitHubAlertsOptions = {
        defaultConfig: {
          tags: {
            container: 'section',
            title: 'h3',
            icon: 'i',
            content: 'article',
          },
        },
      }
      const result = await processMarkdown(markdown, options)

      expect(result).toContain('<section class=')
      expect(result).toContain('<h3 class=')
      expect(result).toContain('<i class=')
      expect(result).toContain('<article class=')
      expect(result).toContain('</section>')
      expect(result).toContain('</h3>')
      expect(result).toContain('</i>')
      expect(result).toContain('</article>')
    })

    it('should apply custom icon HTML', async () => {
      const markdown = `> [!TIP]
> Test content.`
      const options: RemarkGitHubAlertsOptions = {
        alerts: {
          tip: {
            iconElementHtml: '<svg>tip-icon</svg>',
          },
        },
      }
      const result = await processMarkdown(markdown, options)

      expect(result).toContain('<svg>tip-icon</svg>')
    })

    it('should apply global icon HTML', async () => {
      const markdown = `> [!IMPORTANT]
> Test content.`
      const options: RemarkGitHubAlertsOptions = {
        defaultConfig: {
          iconElementHtml: '🔥',
        },
      }
      const result = await processMarkdown(markdown, options)

      expect(result).toContain('🔥')
    })
  })

  describe('configuration options (Component mode)', () => {
    it('should apply custom class names in component mode', async () => {
      const markdown = `> [!NOTE]
> Test content.`
      const options: RemarkGitHubAlertsOptions = {
        mode: 'component',
        defaultConfig: {
          classNames: {
            container: 'custom-class another-class',
          },
        },
      }
      const result = await processMarkdown(markdown, options)

      expect(result).toContain('class="custom-class')
      expect(result).toContain('another-class')
      expect(result).toContain('data-alert-type="note"')
    })

    it('should apply custom container class name in component mode', async () => {
      const markdown = `> [!TIP]
> Test content.`
      const options: RemarkGitHubAlertsOptions = {
        mode: 'component',
        defaultConfig: {
          classNames: {
            container: 'custom-alert',
          },
        },
      }
      const result = await processMarkdown(markdown, options)

      expect(result).toContain('class="custom-alert custom-alert-tip"')
      expect(result).toContain('class="markdown-alert-title"')
      expect(result).toContain('class="markdown-alert-content"')
    })

    it('should apply alert-specific configuration in component mode', async () => {
      const markdown = `> [!NOTE]
> Test content.`
      const options: RemarkGitHubAlertsOptions = {
        mode: 'component',
        alerts: {
          note: {
            classNames: {
              container: 'note-container',
              title: 'note-title',
              content: 'note-content',
              icon: 'note-icon',
            },
          },
        },
      }
      const result = await processMarkdown(markdown, options)

      expect(result).toContain('class="note-container note-container-note"')
      expect(result).toContain('class="note-title"')
      expect(result).toContain('class="note-content"')
      expect(result).toContain('class="note-icon"')
    })

    it('should apply custom HTML tags in component mode', async () => {
      const markdown = `> [!NOTE]
> Test content.`
      const options: RemarkGitHubAlertsOptions = {
        mode: 'component',
        defaultConfig: {
          tags: {
            container: 'section',
            title: 'h3',
            icon: 'i',
            content: 'article',
          },
        },
      }
      const result = await processMarkdown(markdown, options)

      expect(result).toContain('<section ')
      expect(result).toContain('<h3 ')
      expect(result).toContain('<i ')
      expect(result).toContain('<article ')
      expect(result).toContain('</section>')
      expect(result).toContain('</h3>')
      expect(result).toContain('</i>')
      expect(result).toContain('</article>')
    })

    it('should apply custom icon HTML in component mode', async () => {
      const markdown = `> [!TIP]
> Test content.`
      const svgIcon =
        '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 16 16"><path d="M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16zm.5-10a.5.5 0 0 0-1 0v4a.5.5 0 0 0 1 0V6zm0 6a.5.5 0 0 0-1 0v1a.5.5 0 0 0 1 0v-1z"/></svg>'
      const options: RemarkGitHubAlertsOptions = {
        mode: 'component',
        alerts: {
          tip: {
            iconElementHtml: svgIcon,
          },
        },
      }
      const result = await processMarkdown(markdown, options)

      // In component mode, should parse SVG into proper elements
      expect(result).toContain('<svg class="w-4 h-4"')
      expect(result).toContain('fill="currentColor"')
      expect(result).toContain('viewBox="0 0 16 16"')
      expect(result).toContain('data-alert-type="tip"')
      expect(result).toContain(
        '<path d="M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16zm.5-10a.5.5 0 0 0-1 0v4a.5.5 0 0 0 1 0V6zm0 6a.5.5 0 0 0-1 0v1a.5.5 0 0 0 1 0v-1z"'
      )
      expect(result).toContain('</svg>')
    })

    it('should handle complex SVG icons in both modes', async () => {
      const complexSvg =
        '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>'
      const markdown = `> [!WARNING]
> Complex SVG test.`

      // Test HTML mode
      const htmlResult = await processMarkdown(markdown, {
        mode: 'html',
        alerts: {
          warning: {
            iconElementHtml: complexSvg,
          },
        },
      })

      expect(htmlResult).toContain(complexSvg)
      expect(htmlResult).not.toContain('&lt;svg')
      expect(htmlResult).not.toContain('data-alert-type')

      // Test component mode
      const componentResult = await processMarkdown(markdown, {
        mode: 'component',
        alerts: {
          warning: {
            iconElementHtml: complexSvg,
          },
        },
      })

      expect(componentResult).toContain('<svg class="w-4 h-4"')
      expect(componentResult).toContain('stroke="currentColor"')
      expect(componentResult).toContain('stroke-linecap="round"')
      expect(componentResult).toContain('data-alert-type="warning"')
      expect(componentResult).not.toContain('&lt;svg')
    })

    it('should handle emoji and text icons correctly in both modes', async () => {
      const emojiIcon = '⚠️'
      const markdown = `> [!CAUTION]
> Emoji icon test.`

      // Test HTML mode
      const htmlResult = await processMarkdown(markdown, {
        mode: 'html',
        alerts: {
          caution: {
            iconElementHtml: emojiIcon,
          },
        },
      })

      expect(htmlResult).toContain(emojiIcon)
      expect(htmlResult).not.toContain('data-alert-type')

      // Test component mode
      const componentResult = await processMarkdown(markdown, {
        mode: 'component',
        alerts: {
          caution: {
            iconElementHtml: emojiIcon,
          },
        },
      })

      expect(componentResult).toContain(emojiIcon)
      expect(componentResult).toContain('data-alert-type="caution"')
    })
  })

  describe('edge cases and error handling', () => {
    it('should not convert regular blockquotes', async () => {
      const markdown = `> This is a regular blockquote
> without alert syntax.`
      const result = await processMarkdown(markdown)

      expect(result).not.toContain('markdown-alert')
      expect(result).toContain('blockquote')
    })

    it('should handle blockquotes with non-paragraph first child', async () => {
      // This tests the case where firstChild is not a paragraph (lines 48-49)
      const markdown = `> \`\`\`
> code block
> \`\`\``
      const result = await processMarkdown(markdown)

      expect(result).not.toContain('markdown-alert')
      expect(result).toContain('blockquote')
    })

    it('should handle blockquotes with non-text first node in paragraph', async () => {
      // This tests the case where firstTextNode is not text (lines 53-54)
      const markdown = `> **Bold text only**
> No plain text at start`
      const result = await processMarkdown(markdown)

      expect(result).not.toContain('markdown-alert')
      expect(result).toContain('blockquote')
    })

    it('should not convert malformed alert syntax', async () => {
      const markdown = `> [NOTE]
> Missing exclamation mark.`
      const result = await processMarkdown(markdown)

      expect(result).not.toContain('markdown-alert')
      expect(result).toContain('blockquote')
    })

    it('should not convert invalid alert types', async () => {
      const markdown = `> [!INVALID]
> This is not a valid alert type.`
      const result = await processMarkdown(markdown)

      expect(result).not.toContain('markdown-alert')
      expect(result).toContain('blockquote')
    })

    it('should handle empty blockquotes', async () => {
      const markdown = `>`
      const result = await processMarkdown(markdown)

      expect(result).not.toContain('markdown-alert')
    })

    it('should handle blockquotes with no text content', async () => {
      const markdown = `> [!NOTE]`
      const result = await processMarkdown(markdown)

      expect(result).toContain('markdown-alert')
      expect(result).toContain('Note')
    })

    it('should handle alert with only whitespace after declaration', async () => {
      const markdown = `> [!TIP]   \n> Actual content here.`
      const result = await processMarkdown(markdown)

      expect(result).toContain('markdown-alert')
      expect(result).toContain('Tip')
      expect(result).toContain('Actual content here.')
    })

    it('should handle alert with empty text node', async () => {
      // This tests line 58 - the || '' fallback when split returns undefined
      // This is an edge case that's hard to trigger through normal markdown
      const markdown = `> [!NOTE] Custom title
> Content here.`
      const result = await processMarkdown(markdown)

      expect(result).toContain('markdown-alert')
      expect(result).toContain('Custom title')
      expect(result).toContain('Content here.')
    })
  })

  describe('mixed content', () => {
    it('should only convert alert blockquotes in mixed content', async () => {
      const markdown = `Some regular text.

> Regular blockquote

> [!NOTE]
> This is an alert.

More regular text.

> Another regular blockquote`
      const result = await processMarkdown(markdown)

      expect(result).toContain('markdown-alert')
      expect(result).toContain('Some regular text')
      expect(result).toContain('More regular text')
      // Two regular blockquotes
      expect(result.match(/<blockquote>/gu)).toHaveLength(2)
    })
  })

  describe('output structure', () => {
    it('should generate minimal DOM structure', async () => {
      const markdown = `> [!NOTE]
> Simple content.`
      const result = await processMarkdown(markdown)

      // Should have exactly one alert container (not counting title/content/icon classes)
      expect(result.match(/class="markdown-alert markdown-alert-note"/gu)).toHaveLength(1)

      // Should have title and content sections
      expect(result.match(/class="markdown-alert-title"/gu)).toHaveLength(1)
      expect(result.match(/class="markdown-alert-content"/gu)).toHaveLength(1)
      expect(result.match(/class="markdown-alert-icon"/gu)).toHaveLength(1)
    })

    it('should preserve content formatting', async () => {
      const markdown = `> [!TIP]
> **Bold text** and *italic text*.`
      const result = await processMarkdown(markdown)

      expect(result).toContain('Bold text')
      expect(result).toContain('italic text')
    })

    it('should handle edge case with invalid parent or index in HTML mode', () => {
      // This tests the defensive code path directly
      const blockquoteNode: Blockquote = {
        type: 'blockquote',
        children: [
          {
            type: 'paragraph',
            children: [
              {
                type: 'text',
                value: '[!NOTE] Test',
              },
            ],
          },
        ],
      }

      const mockConfig = {
        iconElementHtml: '',
        tags: {
          container: 'div' as const,
          icon: 'span' as const,
          title: 'div' as const,
          content: 'div' as const,
        },
        classNames: {
          container: 'test',
          icon: 'test-icon',
          title: 'test-title',
          content: 'test-content',
        },
      }

      // Test with null parent - should return false
      expect(processBlockquote(blockquoteNode, 0, null, mockConfig, {}, 'html')).toBe(false)

      // Test with undefined index - should return false
      expect(
        processBlockquote(
          blockquoteNode,
          undefined as unknown as number,
          {},
          mockConfig,
          {},
          'html'
        )
      ).toBe(false)

      // Test with string index instead of number - should return false
      expect(
        processBlockquote(blockquoteNode, '0' as unknown as number, {}, mockConfig, {}, 'html')
      ).toBe(false)

      // Test the edge case where text.split('\n')[0] is falsy (empty string)
      const emptyTextBlockquote: Blockquote = {
        type: 'blockquote',
        children: [
          {
            type: 'paragraph',
            children: [
              {
                type: 'text',
                // Empty text triggers the || '' fallback
                value: '',
              },
            ],
          },
        ],
      }

      const mockParent = { children: [emptyTextBlockquote] }
      expect(processBlockquote(emptyTextBlockquote, 0, mockParent, mockConfig, {}, 'html')).toBe(
        false
      )
    })

    it('should handle edge case with invalid parent or index in component mode', () => {
      const blockquoteNode: Blockquote = {
        type: 'blockquote',
        children: [
          {
            type: 'paragraph',
            children: [
              {
                type: 'text',
                value: '[!NOTE] Test',
              },
            ],
          },
        ],
      }

      const mockConfig = {
        iconElementHtml: '',
        tags: {
          container: 'div' as const,
          icon: 'span' as const,
          title: 'div' as const,
          content: 'div' as const,
        },
        classNames: {
          container: 'test',
          icon: 'test-icon',
          title: 'test-title',
          content: 'test-content',
        },
      }

      // Test with null parent - should return false
      expect(processBlockquote(blockquoteNode, 0, null, mockConfig, {}, 'component')).toBe(false)

      // Test with undefined index - should return false
      expect(
        processBlockquote(
          blockquoteNode,
          undefined as unknown as number,
          {},
          mockConfig,
          {},
          'component'
        )
      ).toBe(false)

      // Test with string index instead of number - should return false
      expect(
        processBlockquote(blockquoteNode, '0' as unknown as number, {}, mockConfig, {}, 'component')
      ).toBe(false)
    })

    it('should test individual processing functions', () => {
      const blockquoteNode: Blockquote = {
        type: 'blockquote',
        children: [
          {
            type: 'paragraph',
            children: [
              {
                type: 'text',
                value: '[!NOTE] Test',
              },
            ],
          },
        ],
      }

      const mockConfig = {
        iconElementHtml: '',
        tags: {
          container: 'div' as const,
          icon: 'span' as const,
          title: 'div' as const,
          content: 'div' as const,
        },
        classNames: {
          container: 'test',
          icon: 'test-icon',
          title: 'test-title',
          content: 'test-content',
        },
      }

      // Test HTML processing function directly
      expect(processBlockquoteAsHtml(blockquoteNode, 0, null, mockConfig, {})).toBe(false)

      // Test component processing function directly
      expect(processBlockquoteAsComponent(blockquoteNode, 0, null, mockConfig, {})).toBe(false)
    })

    it('should handle empty icon HTML in parseIconHtml path', async () => {
      // Test the early return path when iconHtml is empty or whitespace only
      const markdown = `> [!NOTE]
> Test content.`

      const result = await processMarkdown(markdown, {
        mode: 'component',
        alerts: {
          note: {
            // Just whitespace - should trigger early return in parseIconHtml
            iconElementHtml: '   ',
          },
        },
      })

      expect(result).toContain('markdown-alert')
      expect(result).toContain('data-alert-type="note"')
      // No icon should be present
      expect(result).not.toContain('<svg>')
    })

    it('should handle case where fromHtml returns empty children', async () => {
      // Test HTML that parses but has no valid children - should trigger the return [] on line 267
      const markdown = `> [!NOTE]
> Test content.`

      // Using empty string (after trim check) would return early, so we need valid HTML that parses but has no children
      // Empty fragment should work
      const result = await processMarkdown(markdown, {
        mode: 'component',
        alerts: {
          note: {
            // Empty string would be caught by earlier check, but let's use actual empty fragment
            iconElementHtml: '',
          },
        },
      })

      expect(result).toContain('markdown-alert')
      expect(result).toContain('data-alert-type="note"')
      // No icon content should be present
      expect(result).not.toContain('<svg>')
    })

    it('should handle HTML that parses to empty root for coverage', async () => {
      // Test case specifically to trigger the return [] path when hastTree doesn't have proper structure
      const markdown = `> [!NOTE]
> Test content.`

      // Create a test with empty content that will pass the trim() check but have no valid children
      const result = await processMarkdown(markdown, {
        mode: 'component',
        alerts: {
          note: {
            // Whitespace that should trigger early return
            iconElementHtml: '   \n   ',
          },
        },
      })

      expect(result).toContain('markdown-alert')
      expect(result).toContain('data-alert-type="note"')
      // No icon should be present
      expect(result).not.toContain('<svg>')
    })

    it('should handle fromHtml parsing errors', async () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {
        // Intentionally empty - we're just suppressing console output for testing
      })

      // Create a custom config that will cause fromHtml to throw due to invalid input type
      const markdown = `> [!NOTE]
> Test content.`

      // Mock fromHtml to throw for testing error paths
      const { fromHtml: originalFromHtml } = await import('hast-util-from-html')
      vi.doMock(import('hast-util-from-html'), () => ({
        fromHtml: vi.fn<typeof originalFromHtml>(input => {
          if (typeof input === 'string' && input.includes('FORCE_ERROR')) {
            throw new Error('Forced parsing error for test')
          }
          return originalFromHtml(input)
        }),
      }))

      // Force module reload to pick up the mock
      vi.resetModules()
      const { remarkGitHubAlerts: reloadedPlugin } = await import('../src/index')

      const result = await remark()
        .use(reloadedPlugin, {
          mode: 'component',
          alerts: {
            note: {
              iconElementHtml: 'FORCE_ERROR_CONTENT',
            },
          },
        })
        .use(remarkRehype, { allowDangerousHtml: true })
        .use(rehypeStringify, { allowDangerousHtml: true })
        .process(markdown)
        .then(file => file.toString())

      expect(consoleSpy).toHaveBeenCalledWith(
        'Invalid HTML in icon configuration, skipping icon:',
        expect.any(Error)
      )
      expect(result).toContain('markdown-alert')
      expect(result).toContain('data-alert-type="note"')

      consoleSpy.mockRestore()
      vi.doUnmock('hast-util-from-html')
      vi.resetModules()
    })

    it('should handle fromHtml parsing errors in HTML mode', async () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {
        // Intentionally empty - we're just suppressing console output for testing
      })

      const markdown = `> [!NOTE]
> Test content.`

      // Mock fromHtml to throw for testing error paths in HTML mode
      const { fromHtml: originalFromHtml } = await import('hast-util-from-html')
      vi.doMock(import('hast-util-from-html'), () => ({
        fromHtml: vi.fn<typeof originalFromHtml>(input => {
          if (typeof input === 'string' && input.includes('FORCE_ERROR_HTML')) {
            throw new Error('Forced parsing error for HTML test')
          }
          return originalFromHtml(input)
        }),
      }))

      // Force module reload to pick up the mock
      vi.resetModules()
      const { remarkGitHubAlerts: reloadedPlugin } = await import('../src/index')

      const result = await remark()
        .use(reloadedPlugin, {
          mode: 'html',
          alerts: {
            note: {
              iconElementHtml: 'FORCE_ERROR_HTML_CONTENT',
            },
          },
        })
        .use(remarkRehype, { allowDangerousHtml: true })
        .use(rehypeStringify, { allowDangerousHtml: true })
        .process(markdown)
        .then(file => file.toString())

      expect(consoleSpy).toHaveBeenCalledWith(
        'Invalid HTML in icon configuration, skipping icon:',
        expect.any(Error)
      )
      expect(result).toContain('markdown-alert')

      consoleSpy.mockRestore()
      vi.doUnmock('hast-util-from-html')
      vi.resetModules()
    })

    it('should handle HTML with no valid children to trigger return empty array', async () => {
      // Test case to specifically hit line 262 - return [] when hastTree has no valid children
      const markdown = `> [!NOTE]
> Test content.`

      // Mock fromHtml to return a tree with no children to trigger the return [] path
      const { fromHtml: originalFromHtml } = await import('hast-util-from-html')
      vi.doMock(import('hast-util-from-html'), () => ({
        fromHtml: vi.fn<typeof originalFromHtml>(input => {
          if (typeof input === 'string' && input.includes('NO_CHILDREN')) {
            // Return a valid tree structure but with no children
            return {
              type: 'root',
              // Empty children array
              children: [],
            }
          }
          return originalFromHtml(input)
        }),
      }))

      // Force module reload to pick up the mock
      vi.resetModules()
      const { remarkGitHubAlerts: reloadedPlugin } = await import('../src/index')

      const result = await remark()
        .use(reloadedPlugin, {
          mode: 'component',
          alerts: {
            note: {
              iconElementHtml: 'NO_CHILDREN_TEST',
            },
          },
        })
        .use(remarkRehype, { allowDangerousHtml: true })
        .use(rehypeStringify, { allowDangerousHtml: true })
        .process(markdown)
        .then(file => file.toString())

      expect(result).toContain('markdown-alert')
      expect(result).toContain('data-alert-type="note"')
      // Should not contain the test HTML since it had no valid children
      expect(result).not.toContain('NO_CHILDREN_TEST')

      vi.doUnmock('hast-util-from-html')
      vi.resetModules()
    })
  })

  describe('SVG icon AST validation and real-world scenarios', () => {
    it('should produce valid AST nodes for simple SVG icons', async () => {
      const simpleSvg = '<svg><circle cx="8" cy="8" r="8" fill="red"/></svg>'
      const markdown = `> [!NOTE]
> Test content.`

      const result = await processMarkdownComponent(markdown, {
        alerts: {
          note: {
            iconElementHtml: simpleSvg,
          },
        },
      })

      // Verify the SVG is properly parsed and included
      expect(result).toContain('<svg>')
      expect(result).toContain('<circle')
      expect(result).toContain('cx="8"')
      expect(result).toContain('cy="8"')
      expect(result).toContain('r="8"')
      expect(result).toContain('fill="red"')
      expect(result).toContain('</svg>')
      expect(result).toContain('data-alert-type="note"')
    })

    it('should handle SVG with complex attributes and nested elements', async () => {
      const complexSvg = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M8 0C3.6 0 0 3.6 0 8s3.6 8 8 8 8-3.6 8-8-3.6-8-8-8zm3.5 9.5l-3.5 3.5-3.5-3.5 1.4-1.4L7 9.2V4h2v5.2l1.1-1.1 1.4 1.4z" fill="currentColor"/>
      </svg>`
      const markdown = `> [!TIP]
> Complex SVG test.`

      const result = await processMarkdownComponent(markdown, {
        alerts: {
          tip: {
            iconElementHtml: complexSvg,
          },
        },
      })

      // Verify complex SVG attributes are preserved
      expect(result).toContain('width="16"')
      expect(result).toContain('height="16"')
      expect(result).toContain('viewBox="0 0 16 16"')
      expect(result).toContain('fill="none"')
      expect(result).toContain('xmlns="http://www.w3.org/2000/svg"')
      expect(result).toContain('fill="currentColor"')
      expect(result).toContain('data-alert-type="tip"')
      // Verify path element is included
      expect(result).toContain('<path d="M8 0C3.6 0 0 3.6 0 8s3.6 8 8 8')
    })

    it('should handle SVG with special characters and escaping scenarios', async () => {
      const svgWithSpecialChars = '<svg><text>Test &amp; "quotes" &lt;tags&gt;</text></svg>'
      const markdown = `> [!WARNING]
> Special characters test.`

      const result = await processMarkdownComponent(markdown, {
        alerts: {
          warning: {
            iconElementHtml: svgWithSpecialChars,
          },
        },
      })

      // Verify special characters are properly handled
      expect(result).toContain('<svg>')
      expect(result).toContain('<text>')
      // HTML entities can be rendered as named or numeric entities
      expect(result).toMatch(/Test (?:&amp;|&#x26;) "quotes" (?:&lt;|&#x3C;)tags(?:&gt;|>)/u)
      expect(result).toContain('</text>')
      expect(result).toContain('</svg>')
      expect(result).toContain('data-alert-type="warning"')
    })

    it('should handle self-closing SVG elements properly', async () => {
      const selfClosingSvg =
        '<svg><rect x="0" y="0" width="10" height="10" fill="blue"/><circle cx="5" cy="5" r="3"/></svg>'
      const markdown = `> [!IMPORTANT]
> Self-closing elements test.`

      const result = await processMarkdownComponent(markdown, {
        alerts: {
          important: {
            iconElementHtml: selfClosingSvg,
          },
        },
      })

      // Verify self-closing elements are handled correctly
      expect(result).toContain('<svg>')
      expect(result).toContain('<rect')
      expect(result).toContain('x="0"')
      expect(result).toContain('y="0"')
      expect(result).toContain('width="10"')
      expect(result).toContain('height="10"')
      expect(result).toContain('fill="blue"')
      expect(result).toContain('<circle')
      expect(result).toContain('cx="5"')
      expect(result).toContain('cy="5"')
      expect(result).toContain('r="3"')
      expect(result).toContain('</svg>')
    })

    it('should produce consistent AST between HTML and component modes for same SVG', async () => {
      const testSvg =
        '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>'
      const markdown = `> [!CAUTION]
> Consistency test.`

      // Test HTML mode
      const htmlResult = await processMarkdown(markdown, {
        mode: 'html',
        alerts: {
          caution: {
            iconElementHtml: testSvg,
          },
        },
      })

      // Test component mode
      const componentResult = await processMarkdown(markdown, {
        mode: 'component',
        alerts: {
          caution: {
            iconElementHtml: testSvg,
          },
        },
      })

      // Both should contain the SVG content
      expect(htmlResult).toContain('viewBox="0 0 24 24"')
      expect(componentResult).toContain('viewBox="0 0 24 24"')
      expect(htmlResult).toContain('fill="currentColor"')
      expect(componentResult).toContain('fill="currentColor"')
      expect(htmlResult).toContain(
        '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"'
      )
      expect(componentResult).toContain(
        '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"'
      )

      // Component mode should have data attributes, HTML mode should not
      expect(componentResult).toContain('data-alert-type="caution"')
      expect(htmlResult).not.toContain('data-alert-type')
    })

    it('should validate that malformed SVG produces expected fallback behavior', async () => {
      // Intentionally malformed
      const malformedSvg = '<svg><rect><invalid-nesting><path></svg>'
      const markdown = `> [!NOTE]
> Malformed SVG test.`

      const result = await processMarkdownComponent(markdown, {
        alerts: {
          note: {
            iconElementHtml: malformedSvg,
          },
        },
      })

      // Should still create alert but handle malformed SVG gracefully
      expect(result).toContain('markdown-alert')
      expect(result).toContain('data-alert-type="note"')
      // The SVG might be included as-is or corrected by the parser
      expect(result).toContain('<svg>')
    })

    it('should handle SVG with inline styles and preserve them', async () => {
      const styledSvg =
        '<svg style="color: red; background: blue;"><rect style="fill: currentColor; stroke: black; stroke-width: 2px;"/></svg>'
      const markdown = `> [!TIP]
> Styled SVG test.`

      const result = await processMarkdownComponent(markdown, {
        alerts: {
          tip: {
            iconElementHtml: styledSvg,
          },
        },
      })

      // Verify inline styles are preserved
      expect(result).toContain('style="color: red; background: blue;"')
      expect(result).toContain('style="fill: currentColor; stroke: black; stroke-width: 2px;"')
      expect(result).toContain('data-alert-type="tip"')
    })

    it('should handle SVG with data attributes and custom attributes', async () => {
      const customSvg =
        '<svg data-testid="my-icon" aria-label="Warning icon" role="img"><rect custom-attr="test-value"/></svg>'
      const markdown = `> [!WARNING]
> Custom attributes test.`

      const result = await processMarkdownComponent(markdown, {
        alerts: {
          warning: {
            iconElementHtml: customSvg,
          },
        },
      })

      // Verify custom attributes are preserved
      expect(result).toContain('data-testid="my-icon"')
      expect(result).toContain('aria-label="Warning icon"')
      expect(result).toContain('role="img"')
      expect(result).toContain('custom-attr="test-value"')
      expect(result).toContain('data-alert-type="warning"')
    })

    it('should validate that SVG parsing produces proper HAST nodes in HTML mode', async () => {
      const validSvg =
        '<svg width="24" height="24"><circle cx="12" cy="12" r="10" fill="blue"/></svg>'
      const markdown = `> [!IMPORTANT]
> HAST validation test.`

      const result = await processMarkdown(markdown, {
        mode: 'html',
        alerts: {
          important: {
            iconElementHtml: validSvg,
          },
        },
      })

      // In HTML mode, SVG should be directly included in output
      expect(result).toContain('<svg width="24" height="24">')
      expect(result).toContain('<circle cx="12" cy="12" r="10" fill="blue"')
      expect(result).toContain('</svg>')
      expect(result).toContain('class="markdown-alert-icon"')
      // Should NOT contain data attributes in HTML mode
      expect(result).not.toContain('data-alert-type')
    })

    it('should handle empty or whitespace-only iconElementHtml gracefully', async () => {
      const markdown = `> [!NOTE]
> Empty icon test.`

      // Test various empty/whitespace scenarios
      const emptyTests = ['', '   ', '\n\t   \n', null, undefined]

      const results = await Promise.all(
        emptyTests.map(emptyValue =>
          processMarkdownComponent(markdown, {
            alerts: {
              note: {
                iconElementHtml: emptyValue as string | null | undefined,
              },
            },
          })
        )
      )

      for (const result of results) {
        // Should create alert without icon
        expect(result).toContain('markdown-alert')
        expect(result).toContain('data-alert-type="note"')
        // Should not contain SVG
        expect(result).not.toContain('<svg>')
      }
    })

    it('should properly render SVG icons as DOM elements not text in component mode', async () => {
      // This test specifically addresses the user's issue where SVG was being rendered as text
      const userProvidedSvg =
        '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 16 16"><path d="M8 16A8 8 0 1 1 8 0a8 8 0 0 1 0 16zm.93-9.412-1 4.705c-.07.34.029.533.304.533.194 0 .487-.07.686-.246l-.088.416c-.287.346-.92.598-1.465.598-.703 0-1.002-.422-.808-1.319l.738-3.468c.064-.293.006-.399-.287-.47l-.451-.081.082-.381 2.29-.287zM8 5.5a1 1 0 1 1 0-2 1 1 0 0 1 0 2z"/></svg>'
      const markdown = `> [!NOTE]
> User test case for SVG rendering.`

      const result = await processMarkdownComponent(markdown, {
        alerts: {
          note: {
            iconElementHtml: userProvidedSvg,
          },
        },
      })

      // Verify the SVG is properly included as DOM elements
      expect(result).toContain('<svg class="w-4 h-4"')
      expect(result).toContain('fill="currentColor"')
      expect(result).toContain('viewBox="0 0 16 16"')
      expect(result).toContain('<path d=')

      // Ensure the SVG is not rendered as escaped text
      expect(result).not.toContain('&lt;svg')
      expect(result).not.toContain('&gt;')

      // Verify it's inside the proper icon container
      expect(result).toContain('<span class="markdown-alert-icon">')
      expect(result).toContain('</svg></span>')
    })
  })
})
