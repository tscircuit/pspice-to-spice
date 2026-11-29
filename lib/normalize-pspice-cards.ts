import {
  NodeRef,
  ParamList,
  type SpiceCardInput,
  Subckt,
  SubcktInstance,
} from "spicets"
import { parseSubcktInstanceSource } from "./parse-subckt-instance-source"

export function normalizePspiceCards(
  cards: SpiceCardInput[],
  stripParamsKeyword: boolean,
): void {
  for (const card of cards) {
    if (card instanceof Subckt) {
      normalizePspiceCards(card.cards, stripParamsKeyword)
      continue
    }
    if (card instanceof SubcktInstance && card.originalSource !== undefined) {
      const parsed = parseSubcktInstanceSource(card.originalSource)
      if (!parsed) continue
      card.nodes = parsed.nodes.map((name) => new NodeRef(name))
      card.subckt = parsed.subckt
      card.params = new ParamList(parsed.entries)
      if (stripParamsKeyword && parsed.hasParamsKeyword) {
        card.originalSource = undefined
      }
    }
  }
}
