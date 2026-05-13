const DOCUMENT_SELECTOR_PATTERN = /^(?::root|html|body|\*)(?:$|[\s[.:#>+~])/
const PSEUDO_ELEMENT_PATTERN = /::[a-zA-Z-]+(?:\([^)]*\))?/g

function splitSelectorList(selectorText: string) {
  const selectors: string[] = []
  let current = ''
  let parenDepth = 0
  let bracketDepth = 0
  let quote: string | null = null

  for (const char of selectorText) {
    if (quote) {
      current += char
      if (char === quote) {
        quote = null
      }
      continue
    }

    if (char === '"' || char === "'") {
      quote = char
      current += char
      continue
    }

    if (char === '(') {
      parenDepth += 1
    } else if (char === ')') {
      parenDepth = Math.max(0, parenDepth - 1)
    } else if (char === '[') {
      bracketDepth += 1
    } else if (char === ']') {
      bracketDepth = Math.max(0, bracketDepth - 1)
    }

    if (char === ',' && parenDepth === 0 && bracketDepth === 0) {
      selectors.push(current.trim())
      current = ''
      continue
    }

    current += char
  }

  if (current.trim()) {
    selectors.push(current.trim())
  }

  return selectors
}

function normalizeQueryableSelector(selector: string) {
  return selector.replace(PSEUDO_ELEMENT_PATTERN, '').trim()
}

function isDocumentSelector(selector: string) {
  return DOCUMENT_SELECTOR_PATTERN.test(normalizeQueryableSelector(selector))
}

function elementMatchesSelector(root: Element, selector: string) {
  const queryableSelector = normalizeQueryableSelector(selector)

  if (!queryableSelector) {
    return false
  }

  if (isDocumentSelector(queryableSelector)) {
    return true
  }

  try {
    return root.matches(queryableSelector) || root.querySelector(queryableSelector) !== null
  } catch {
    return false
  }
}

function shouldIncludeStyleRule(rule: CSSStyleRule, exportRoot: Element) {
  return splitSelectorList(rule.selectorText).some((selector) =>
    elementMatchesSelector(exportRoot, selector),
  )
}

function hasNestedCssRules(rule: CSSRule): rule is CSSRule & { cssRules: CSSRuleList } {
  return 'cssRules' in rule
}

function wrapNestedRule(rule: CSSRule, ruleTexts: string[]) {
  const prelude = rule.cssText.slice(0, rule.cssText.indexOf('{')).trim()

  if (!prelude) {
    return ruleTexts.join('\n')
  }

  return `${prelude} {\n${ruleTexts.join('\n')}\n}`
}

function collectExportRuleTexts(ruleList: CSSRuleList, exportRoot: Element): string[] {
  const collectedRules: string[] = []

  for (const rule of Array.from(ruleList)) {
    if (rule instanceof CSSStyleRule) {
      if (shouldIncludeStyleRule(rule, exportRoot)) {
        collectedRules.push(rule.cssText)
      }
      continue
    }

    if (rule instanceof CSSPageRule) {
      collectedRules.push(rule.cssText)
      continue
    }

    if (hasNestedCssRules(rule)) {
      const nestedRuleTexts = collectExportRuleTexts(rule.cssRules, exportRoot)

      if (nestedRuleTexts.length > 0) {
        collectedRules.push(wrapNestedRule(rule, nestedRuleTexts))
      }
    }
  }

  return collectedRules
}

export function buildExportStyles(exportRoot: Element) {
  const collectedRules: string[] = []

  for (const sheet of Array.from(document.styleSheets)) {
    try {
      collectedRules.push(...collectExportRuleTexts(sheet.cssRules, exportRoot))
    } catch {
      // Skip stylesheets that are not readable in the current document.
    }
  }

  return collectedRules.join('\n')
}
