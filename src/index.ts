import type { Blockquote, Html, Paragraph, PhrasingContent, Root, Text } from 'mdast'
import type { PartialDeep } from 'type-fest'
import type { Plugin } from 'unified'
import { visit } from 'unist-util-visit'
import type { VFile } from 'vfile'

type HtmlElement =
  | 'html'
  | 'head'
  | 'body'
  | 'base'
  | 'link'
  | 'meta'
  | 'style'
  | 'title'
  | 'address'
  | 'article'
  | 'aside'
  | 'footer'
  | 'header'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'h5'
  | 'h6'
  | 'hgroup'
  | 'main'
  | 'nav'
  | 'section'
  | 'search'
  | 'blockquote'
  | 'dd'
  | 'div'
  | 'dl'
  | 'dt'
  | 'figcaption'
  | 'figure'
  | 'hr'
  | 'li'
  | 'menu'
  | 'ol'
  | 'p'
  | 'pre'
  | 'ul'
  | 'a'
  | 'abbr'
  | 'b'
  | 'bdi'
  | 'bdo'
  | 'br'
  | 'cite'
  | 'code'
  | 'data'
  | 'dfn'
  | 'em'
  | 'i'
  | 'kbd'
  | 'mark'
  | 'q'
  | 'rp'
  | 'rt'
  | 'ruby'
  | 's'
  | 'samp'
  | 'small'
  | 'span'
  | 'strong'
  | 'sub'
  | 'sup'
  | 'time'
  | 'u'
  | 'var'
  | 'wbr'
  | 'area'
  | 'audio'
  | 'img'
  | 'map'
  | 'track'
  | 'video'
  | 'embed'
  | 'iframe'
  | 'object'
  | 'picture'
  | 'source'
  | 'svg'
  | 'math'
  | 'canvas'
  | 'noscript'
  | 'script'
  | 'del'
  | 'ins'
  | 'caption'
  | 'col'
  | 'colgroup'
  | 'table'
  | 'tbody'
  | 'td'
  | 'tfoot'
  | 'th'
  | 'thead'
  | 'tr'
  | 'button'
  | 'datalist'
  | 'fieldset'
  | 'form'
  | 'input'
  | 'label'
  | 'legend'
  | 'meter'
  | 'optgroup'
  | 'option'
  | 'output'
  | 'progress'
  | 'select'
  | 'textarea'
  | 'details'
  | 'dialog'
  | 'summary'
  | 'slot'
  | 'template'

export type AlertConfig = {
  iconElementHtml: string
  tags: {
    container: HtmlElement
    icon: HtmlElement
    title: HtmlElement
    content: HtmlElement
  }
  classNames: {
    container: string
    icon: string
    title: string
    content: string
  }
}

export type AlertsConfig = {
  note?: PartialDeep<AlertConfig>
  tip?: PartialDeep<AlertConfig>
  important?: PartialDeep<AlertConfig>
  warning?: PartialDeep<AlertConfig>
  caution?: PartialDeep<AlertConfig>
}

export type RenderMode = 'html' | 'component' | 'auto'

export type RemarkGitHubAlertsOptions = {
  alerts?: AlertsConfig
  defaultConfig?: PartialDeep<AlertConfig>
  mode?: RenderMode
}

const ALERT_TYPES = ['NOTE', 'TIP', 'IMPORTANT', 'WARNING', 'CAUTION'] as const
type AlertType = (typeof ALERT_TYPES)[number]

const DEFAULT_CONFIG: AlertConfig = {
  iconElementHtml: '',
  tags: {
    container: 'div',
    icon: 'span',
    title: 'div',
    content: 'div',
  },
  classNames: {
    container: 'markdown-alert',
    icon: 'markdown-alert-icon',
    title: 'markdown-alert-title',
    content: 'markdown-alert-content',
  },
}

const DEFAULT_ICONS: Record<Lowercase<AlertType>, string> = {
  note: '',
  tip: '',
  important: '',
  warning: '',
  caution: '',
}

function isAlertBlockquote(node: Blockquote): {
  isAlert: boolean
  type?: AlertType
  title?: string
} {
  if (!node.children || node.children.length === 0) {
    return { isAlert: false }
  }

  const firstChild = node.children[0]
  if (!firstChild || firstChild.type !== 'paragraph') {
    return { isAlert: false }
  }

  const firstTextNode = firstChild.children[0]
  if (!firstTextNode || firstTextNode.type !== 'text') {
    return { isAlert: false }
  }

  const text = firstTextNode.value
  const firstLine = text.split('\n')[0] || ''
  const alertMatch = firstLine.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:\s+(.*))?$/)

  if (!alertMatch) {
    return { isAlert: false }
  }

  const alertType = alertMatch[1] as AlertType
  const customTitle = alertMatch[2]?.trim()

  return {
    isAlert: true,
    type: alertType,
    title: customTitle || alertType.charAt(0) + alertType.slice(1).toLowerCase(),
  }
}

function escapeHtml(text: string): string {
  const replacements = [
    ['&', '&amp;'],
    ['<', '&lt;'],
    ['>', '&gt;'],
    ['"', '&quot;'],
    ["'", '&#039;'],
  ] as const

  let result = text
  for (const [char, entity] of replacements) {
    result = result.replaceAll(char, entity)
  }
  return result
}

function detectRenderMode(file?: VFile): RenderMode {
  if (!file) return 'html'

  const data = file.data || {}

  if (data['reactMarkdown'] === true) {
    return 'component'
  }

  if (data['mdx'] === true || file.extname === '.mdx') {
    return 'component'
  }

  if (data['allowDangerousHtml'] === false) {
    return 'component'
  }

  return 'html'
}

function extractTextContent(node: PhrasingContent): string {
  if (node.type === 'text') {
    return node.value
  }
  if ('children' in node && node.children && Array.isArray(node.children)) {
    return node.children.map(extractTextContent).join('')
  }
  return ''
}

function createAlertComponent(
  type: AlertType,
  title: string,
  children: Blockquote['children'],
  config: AlertConfig
): Record<string, unknown> {
  const alertTypeKey = type.toLowerCase() as Lowercase<AlertType>
  const containerClasses = [
    config.classNames.container,
    `${config.classNames.container}-${alertTypeKey}`,
  ]
    .filter(Boolean)
    .join(' ')

  // For component mode, we need to include raw HTML as an html node type
  const iconChildren = config.iconElementHtml
    ? [{ type: 'html', value: config.iconElementHtml }]
    : []

  return {
    type: config.tags.container,
    data: {
      hName: config.tags.container,
      hProperties: {
        className: containerClasses,
        'data-alert-type': alertTypeKey,
      },
    },
    children: [
      {
        type: config.tags.title,
        data: {
          hName: config.tags.title,
          hProperties: {
            className: config.classNames.title,
          },
        },
        children: [
          {
            type: config.tags.icon,
            data: {
              hName: config.tags.icon,
              hProperties: {
                className: config.classNames.icon,
              },
            },
            children: iconChildren,
          },
          { type: 'text', value: title },
        ],
      },
      {
        type: config.tags.content,
        data: {
          hName: config.tags.content,
          hProperties: {
            className: config.classNames.content,
          },
        },
        children: children,
      },
    ],
  }
}

function createAlertHtml(
  type: AlertType,
  title: string,
  content: string,
  config: AlertConfig
): string {
  const alertTypeKey = type.toLowerCase() as Lowercase<AlertType>
  const containerClasses = [
    config.classNames.container,
    `${config.classNames.container}-${alertTypeKey}`,
  ]
    .filter(Boolean)
    .join(' ')

  const iconHtml = config.iconElementHtml || DEFAULT_ICONS[alertTypeKey]

  return `<${config.tags.container} class="${escapeHtml(containerClasses)}">
  <${config.tags.title} class="${escapeHtml(config.classNames.title)}">
    <${config.tags.icon} class="${escapeHtml(config.classNames.icon)}">${iconHtml}</${config.tags.icon}>
    ${escapeHtml(title)}
  </${config.tags.title}>
  <${config.tags.content} class="${escapeHtml(config.classNames.content)}">
    ${content}
  </${config.tags.content}>
</${config.tags.container}>`
}

function mergeConfig(
  defaultConfig: AlertConfig,
  userConfig?: PartialDeep<AlertConfig>
): AlertConfig {
  if (!userConfig) return defaultConfig

  return {
    iconElementHtml: userConfig.iconElementHtml ?? defaultConfig.iconElementHtml,
    tags: {
      container: userConfig.tags?.container ?? defaultConfig.tags.container,
      icon: userConfig.tags?.icon ?? defaultConfig.tags.icon,
      title: userConfig.tags?.title ?? defaultConfig.tags.title,
      content: userConfig.tags?.content ?? defaultConfig.tags.content,
    },
    classNames: {
      container: userConfig.classNames?.container ?? defaultConfig.classNames.container,
      icon: userConfig.classNames?.icon ?? defaultConfig.classNames.icon,
      title: userConfig.classNames?.title ?? defaultConfig.classNames.title,
      content: userConfig.classNames?.content ?? defaultConfig.classNames.content,
    },
  }
}

function processBlockquoteContent(node: Blockquote): Blockquote['children'] {
  const firstParagraph = node.children[0] as Paragraph
  const firstTextNode = firstParagraph.children[0] as Text
  const alertDeclarationMatch = firstTextNode.value.match(
    /^\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:\s+.*)?$/
  )

  if (alertDeclarationMatch) {
    const remainingText = firstTextNode.value
      .replace(/^\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/, '')
      .trim()

    if (remainingText) {
      firstTextNode.value = remainingText
    } else {
      firstParagraph.children.shift()
      if (firstParagraph.children.length === 0) {
        node.children.shift()
      }
    }
  }

  return node.children
}

export function processBlockquoteAsComponent(
  node: Blockquote,
  index: number | undefined,
  parent: unknown,
  baseConfig: AlertConfig,
  alerts: AlertsConfig
): boolean {
  if (!parent || typeof index !== 'number') return false

  const alertInfo = isAlertBlockquote(node)
  if (!alertInfo.isAlert || !alertInfo.type || !alertInfo.title) return false

  const alertTypeKey = alertInfo.type.toLowerCase() as keyof AlertsConfig
  const alertConfig = mergeConfig(baseConfig, alerts[alertTypeKey])

  const processedChildren = processBlockquoteContent(node)
  const componentNode = createAlertComponent(
    alertInfo.type,
    alertInfo.title,
    processedChildren,
    alertConfig
  )

  if (
    parent &&
    typeof parent === 'object' &&
    'children' in parent &&
    Array.isArray(parent.children)
  ) {
    parent.children[index] = componentNode as unknown as Blockquote
  }

  return true
}

export function processBlockquoteAsHtml(
  node: Blockquote,
  index: number | undefined,
  parent: unknown,
  baseConfig: AlertConfig,
  alerts: AlertsConfig
): boolean {
  if (!parent || typeof index !== 'number') return false

  const alertInfo = isAlertBlockquote(node)
  if (!alertInfo.isAlert || !alertInfo.type || !alertInfo.title) return false

  const alertTypeKey = alertInfo.type.toLowerCase() as keyof AlertsConfig
  const alertConfig = mergeConfig(baseConfig, alerts[alertTypeKey])

  processBlockquoteContent(node)

  const contentHtml = node.children
    .map(child => {
      if (child.type === 'paragraph') {
        const textContent = child.children.map(extractTextContent).join('')
        return `<p>${escapeHtml(textContent)}</p>`
      }
      return ''
    })
    .join('\n    ')

  const alertHtml = createAlertHtml(alertInfo.type, alertInfo.title, contentHtml, alertConfig)

  const htmlNode: Html = {
    type: 'html',
    value: alertHtml,
  }

  if (
    parent &&
    typeof parent === 'object' &&
    'children' in parent &&
    Array.isArray(parent.children)
  ) {
    parent.children[index] = htmlNode
  }

  return true
}

export function processBlockquote(
  node: Blockquote,
  index: number | undefined,
  parent: unknown,
  baseConfig: AlertConfig,
  alerts: AlertsConfig,
  mode: RenderMode = 'html'
): boolean {
  if (mode === 'component') {
    return processBlockquoteAsComponent(node, index, parent, baseConfig, alerts)
  }
  return processBlockquoteAsHtml(node, index, parent, baseConfig, alerts)
}

export const remarkGitHubAlerts: Plugin<[RemarkGitHubAlertsOptions?], Root> = (options = {}) => {
  const { alerts = {}, defaultConfig, mode = 'auto' } = options
  const baseConfig = mergeConfig(DEFAULT_CONFIG, defaultConfig)

  return (tree, file) => {
    const renderMode = mode === 'auto' ? detectRenderMode(file) : mode

    visit(tree, 'blockquote', (node: Blockquote, index, parent) => {
      processBlockquote(node, index, parent, baseConfig, alerts, renderMode)
    })

    return tree
  }
}

export default remarkGitHubAlerts
