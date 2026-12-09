import type { ElementContent, Nodes as HastNodes } from 'hast'
import { fromHtml } from 'hast-util-from-html'
import { toHtml } from 'hast-util-to-html'
import { h } from 'hastscript'
import type { Blockquote, Definition, Html, Nodes, Paragraph, Root, Text } from 'mdast'
import { toHast } from 'mdast-util-to-hast'
import type { Plugin } from 'unified'
import { u } from 'unist-builder'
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

export interface AlertConfig {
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

type DeepPartial<T> = {
  [Key in keyof T]?: T[Key] extends object ? DeepPartial<T[Key]> : T[Key]
}

export interface AlertsConfig {
  note?: DeepPartial<AlertConfig>
  tip?: DeepPartial<AlertConfig>
  important?: DeepPartial<AlertConfig>
  warning?: DeepPartial<AlertConfig>
  caution?: DeepPartial<AlertConfig>
}

export type RenderMode = 'html' | 'component' | 'auto'

export interface RemarkGitHubAlertsOptions {
  alerts?: AlertsConfig
  defaultConfig?: DeepPartial<AlertConfig>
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

  const [firstChild] = node.children
  if (!firstChild || firstChild.type !== 'paragraph') {
    return { isAlert: false }
  }

  const [firstTextNode] = firstChild.children
  if (!firstTextNode || firstTextNode.type !== 'text') {
    return { isAlert: false }
  }

  const text = firstTextNode.value
  const firstLine = text.split('\n')[0] || ''
  const alertMatch = firstLine.match(
    /^\[!(?<type>NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:\s+(?<title>.*))?$/u
  )

  if (!alertMatch) {
    return { isAlert: false }
  }

  const alertType = alertMatch.groups?.['type'] as AlertType
  const customTitle = alertMatch.groups?.['title']?.trim()

  return {
    isAlert: true,
    type: alertType,
    title: customTitle || alertType.charAt(0) + alertType.slice(1).toLowerCase(),
  }
}

// Removed: Using hast-util-to-html instead of custom escapeHtml function

function detectRenderMode(file?: VFile): RenderMode {
  if (!file) {
    return 'html'
  }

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

function parseIconHtml(iconHtml: string): ElementContent[] {
  if (!iconHtml || !iconHtml.trim()) {
    return []
  }

  try {
    // Parse HTML string into proper HAST nodes
    const hastTree = fromHtml(iconHtml, { fragment: true })

    if (hastTree.type === 'root' && hastTree.children && hastTree.children.length > 0) {
      // Return the actual HAST elements, not raw HTML nodes
      return hastTree.children.filter(
        (child): child is ElementContent => child.type === 'element' || child.type === 'text'
      )
    }

    return []
  } catch (error) {
    // If parsing fails, warn and skip the icon
    console.warn('Invalid HTML in icon configuration, skipping icon:', error)
    return []
  }
}

// The content element as an mdast node that remark-rehype turns into
// `tags.content`. Component mode leaves it in the tree and HTML mode converts
// it with the same handlers, so both modes render the same body.
function createContentNode(children: Blockquote['children'], config: AlertConfig) {
  return u(
    config.tags.content,
    {
      data: {
        hName: config.tags.content,
        hProperties: {
          className: config.classNames.content,
        },
      },
    },
    children
  )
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

  // Parse icon HTML into HAST nodes
  const iconChildren = parseIconHtml(config.iconElementHtml)

  // Use unist-builder for cleaner node creation
  return u(
    config.tags.container,
    {
      data: {
        hName: config.tags.container,
        hProperties: {
          className: containerClasses,
          'data-alert-type': alertTypeKey,
        },
      },
    },
    [
      u(
        config.tags.title,
        {
          data: {
            hName: config.tags.title,
            hProperties: {
              className: config.classNames.title,
            },
          },
        },
        [
          u(config.tags.icon, {
            data: {
              hName: config.tags.icon,
              hProperties: {
                className: config.classNames.icon,
              },
              // Place HAST nodes in data.hChildren
              hChildren: iconChildren,
            },
          }),
          u('text', title),
        ]
      ),
      createContentNode(children, config),
    ]
  )
}

function createAlertHtml(
  type: AlertType,
  title: string,
  contentElement: HastNodes,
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

  // For HTML mode, create HAST nodes directly from HTML
  let iconElements: ElementContent[] = []
  if (iconHtml) {
    try {
      const hastTree = fromHtml(iconHtml, { fragment: true })
      if (hastTree.type === 'root' && hastTree.children) {
        iconElements = hastTree.children.filter(
          (child): child is ElementContent => child.type === 'element' || child.type === 'text'
        )
      }
    } catch (error) {
      console.warn('Invalid HTML in icon configuration, skipping icon:', error)
    }
  }

  // Use hastscript to create HAST tree structure
  const titleElement = h(config.tags.title, { class: config.classNames.title }, [
    h(config.tags.icon, { class: config.classNames.icon }, iconElements),
    title,
  ])

  // For HTML mode, don't include data attributes (as expected by tests)
  const containerElement = h(
    config.tags.container,
    {
      class: containerClasses,
    },
    [titleElement, contentElement]
  )

  return toHtml(containerElement, { allowDangerousHtml: true })
}

function mergeConfig(
  defaultConfig: AlertConfig,
  userConfig?: DeepPartial<AlertConfig>
): AlertConfig {
  if (!userConfig) {
    return defaultConfig
  }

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

// The first line of the first text node is the declaration: the marker and an
// optional title. Everything after it is the body, kept as written.
function processBlockquoteContent(node: Blockquote): Blockquote['children'] {
  const firstParagraph = node.children[0] as Paragraph
  const firstTextNode = firstParagraph.children[0] as Text
  const declarationEnd = firstTextNode.value.indexOf('\n')
  const body = declarationEnd === -1 ? '' : firstTextNode.value.slice(declarationEnd + 1)

  if (body) {
    firstTextNode.value = body
    return node.children
  }

  firstParagraph.children.shift()
  // Trailing spaces turn the end of the declaration line into a hard break.
  if (firstParagraph.children[0]?.type === 'break') {
    firstParagraph.children.shift()
  }
  if (firstParagraph.children.length === 0) {
    node.children.shift()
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
  if (!parent || typeof index !== 'number') {
    return false
  }

  const alertInfo = isAlertBlockquote(node)
  if (!alertInfo.isAlert || !alertInfo.type || !alertInfo.title) {
    return false
  }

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
  alerts: AlertsConfig,
  definitions: Definition[] = []
): boolean {
  if (!parent || typeof index !== 'number') {
    return false
  }

  const alertInfo = isAlertBlockquote(node)
  if (!alertInfo.isAlert || !alertInfo.type || !alertInfo.title) {
    return false
  }

  const alertTypeKey = alertInfo.type.toLowerCase() as keyof AlertsConfig
  const alertConfig = mergeConfig(baseConfig, alerts[alertTypeKey])

  const body = processBlockquoteContent(node)
  // The definitions come first so that reference links in the body resolve.
  // They render nothing. The node type is custom, so mdast's types do not know it.
  const contentNode = createContentNode([...definitions, ...body], alertConfig) as unknown as Nodes
  const contentElement = toHast(contentNode, { allowDangerousHtml: true })

  const alertHtml = createAlertHtml(alertInfo.type, alertInfo.title, contentElement, alertConfig)

  // Use unist-builder for consistent node creation
  const htmlNode = u('html', alertHtml) as Html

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
  mode: RenderMode = 'html',
  definitions: Definition[] = []
): boolean {
  if (mode === 'component') {
    return processBlockquoteAsComponent(node, index, parent, baseConfig, alerts)
  }
  return processBlockquoteAsHtml(node, index, parent, baseConfig, alerts, definitions)
}

export const remarkGitHubAlerts: Plugin<[RemarkGitHubAlertsOptions?], Root> = (options = {}) => {
  const { alerts = {}, defaultConfig, mode = 'auto' } = options
  const baseConfig = mergeConfig(DEFAULT_CONFIG, defaultConfig)

  return (tree, file) => {
    const renderMode = mode === 'auto' ? detectRenderMode(file) : mode

    // HTML mode converts each body on its own, away from the document's definitions.
    const definitions: Definition[] = []
    if (renderMode === 'html') {
      visit(tree, 'definition', definition => {
        definitions.push(definition)
      })
    }

    visit(tree, 'blockquote', (node: Blockquote, index, parent) => {
      processBlockquote(node, index, parent, baseConfig, alerts, renderMode, definitions)
    })

    return tree
  }
}

export default remarkGitHubAlerts
