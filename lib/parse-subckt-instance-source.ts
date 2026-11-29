import {
  type SpiceToken,
  significantTokens,
  tokenValue,
  tokenizeSpice,
} from "spicets"

export function parseSubcktInstanceSource(source: string): {
  nodes: string[]
  subckt: string
  entries: Array<[string, string]>
  hasParamsKeyword: boolean
} | null {
  const tokenized = tokenizeSpice(source, {
    preserveWhitespace: true,
    preserveComments: false,
  })
  const tokens = significantTokens(tokenized.tokens).filter(
    (token) => token.type !== "comment",
  )
  if (tokens.length < 3) return null

  let paramsKeywordIndex = -1
  let firstAssignmentIndex = -1
  for (let index = 1; index < tokens.length; index += 1) {
    const text = tokenValue(tokens[index])
    if (
      text?.toLowerCase() === "params" &&
      tokens[index + 1]?.type === "punctuation" &&
      tokens[index + 1]?.raw === ":"
    ) {
      paramsKeywordIndex = index
      break
    }
    if (
      firstAssignmentIndex === -1 &&
      tokens[index + 1]?.type === "operator" &&
      tokens[index + 1]?.raw === "="
    ) {
      firstAssignmentIndex = index
    }
  }

  const boundaryIndex =
    paramsKeywordIndex !== -1 ? paramsKeywordIndex : firstAssignmentIndex
  if (boundaryIndex < 2) return null

  const nodeTokens = tokens.slice(1, boundaryIndex - 1)
  const subckt = tokenValue(tokens[boundaryIndex - 1])
  if (!subckt || nodeTokens.length === 0) return null

  const entries: Array<[string, string]> = []
  let cursor =
    paramsKeywordIndex !== -1 ? paramsKeywordIndex + 2 : boundaryIndex
  while (cursor < tokens.length) {
    const current = tokens[cursor]
    if (!current || (current.type === "punctuation" && current.raw === ",")) {
      cursor += 1
      continue
    }
    const exprStartToken = tokens[cursor + 2]
    if (tokens[cursor + 1]?.raw === "=" && exprStartToken) {
      const name = tokenValue(current)
      let endCursor = cursor + 2
      let braceDepth = 0
      let parenDepth = 0
      while (endCursor < tokens.length) {
        const exprToken: SpiceToken | undefined = tokens[endCursor]
        if (!exprToken) break
        if (braceDepth === 0 && parenDepth === 0) {
          if (exprToken.raw === ",") break
          if (endCursor > cursor + 2 && tokens[endCursor + 1]?.raw === "=") {
            break
          }
        }
        if (exprToken.type !== "string") {
          for (const char of exprToken.raw) {
            if (char === "{") braceDepth += 1
            else if (char === "}") braceDepth -= 1
            else if (char === "(") parenDepth += 1
            else if (char === ")") parenDepth -= 1
          }
        }
        endCursor += 1
      }
      const exprEndToken = tokens[endCursor - 1]
      if (name && exprEndToken) {
        const startOffset = exprStartToken.range.start.offset
        const endOffset = exprEndToken.range.end.offset
        const exprText = tokenized.tokens
          .filter(
            (token) =>
              token.range.start.offset >= startOffset &&
              token.range.end.offset <= endOffset,
          )
          .map((token) =>
            token.type === "newline" || token.type === "continuation"
              ? " "
              : token.raw,
          )
          .join("")
          .trim()
        entries.push([name, exprText])
      }
      cursor = endCursor
      continue
    }
    cursor += 1
  }

  return {
    nodes: nodeTokens.map((token) => tokenValue(token) ?? token.raw),
    subckt,
    entries,
    hasParamsKeyword: paramsKeywordIndex !== -1,
  }
}
