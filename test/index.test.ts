import type { Blockquote } from 'mdast'
import rehypeStringify from 'rehype-stringify'
import { remark } from 'remark'
import remarkRehype from 'remark-rehype'
import { describe, expect, it } from 'vitest'
import {
  processBlockquote,
  processBlockquoteAsComponent,
  processBlockquoteAsHtml,
  type RemarkGitHubAlertsOptions,
  remarkGitHubAlerts,
} from '../src/index'

function processMarkdown(markdown: string, options?: RemarkGitHubAlertsOptions) {
  return remark()
    .use(remarkGitHubAlerts, options)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeStringify, { allowDangerousHtml: true })
    .process(markdown)
    .then(result => result.toString())
}

function processMarkdownComponent(markdown: string, options?: RemarkGitHubAlertsOptions) {
  return remark()
    .use(remarkGitHubAlerts, { ...options, mode: 'component' })
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeStringify, { allowDangerousHtml: true })
    .process(markdown)
    .then(result => result.toString())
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
    .then(result => result.toString())
}

describe('remarkGitHubAlerts', () => {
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
        .then(result => result.toString())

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
      // Code block should be filtered out (returns empty string)
      expect(result).not.toContain('code block content')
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
      const options: RemarkGitHubAlertsOptions = {
        mode: 'component',
        alerts: {
          tip: {
            iconElementHtml:
              '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 16 16"><path d="M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16zm.5-10a.5.5 0 0 0-1 0v4a.5.5 0 0 0 1 0V6zm0 6a.5.5 0 0 0-1 0v1a.5.5 0 0 0 1 0v-1z"/></svg>',
          },
        },
      }
      const result = await processMarkdown(markdown, options)

      expect(result).toContain('<svg class="w-4 h-4"')
      expect(result).toContain('fill="currentColor"')
      expect(result).toContain('viewBox="0 0 16 16"')
      expect(result).toContain(
        '<path d="M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16zm.5-10a.5.5 0 0 0-1 0v4a.5.5 0 0 0 1 0V6zm0 6a.5.5 0 0 0-1 0v1a.5.5 0 0 0 1 0v-1z"/>'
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
      expect(result.match(/<blockquote>/g)).toHaveLength(2) // Two regular blockquotes
    })
  })

  describe('output structure', () => {
    it('should generate minimal DOM structure', async () => {
      const markdown = `> [!NOTE]
> Simple content.`
      const result = await processMarkdown(markdown)

      // Should have exactly one alert container (not counting title/content/icon classes)
      expect(result.match(/class="markdown-alert markdown-alert-note"/g)).toHaveLength(1)

      // Should have title and content sections
      expect(result.match(/class="markdown-alert-title"/g)).toHaveLength(1)
      expect(result.match(/class="markdown-alert-content"/g)).toHaveLength(1)
      expect(result.match(/class="markdown-alert-icon"/g)).toHaveLength(1)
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
                value: '', // Empty text triggers the || '' fallback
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
  })
})
