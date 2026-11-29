import {
  type SpiceDialect,
  type SpiceNetlist,
  type SpiceParseOptions,
  type SpiceSerializeOptions,
  parseSpiceNetlist,
} from "spicets"
import { normalizePspiceCards } from "./normalize-pspice-cards"

export interface PspiceToSpiceOptions {
  parse?: Omit<SpiceParseOptions, "dialect"> & {
    dialect?: SpiceDialect
  }
  serialize?: SpiceSerializeOptions
}

export function parsePspice(
  source: string,
  options: PspiceToSpiceOptions["parse"] = {},
): SpiceNetlist {
  const netlist = parseSpiceNetlist(source, {
    ...options,
    dialect: options.dialect ?? "pspice",
  })
  if (netlist.dialect === "pspice") {
    normalizePspiceCards(netlist.cards, false)
  }
  return netlist
}

export function pspiceToSpice(
  source: string,
  options: PspiceToSpiceOptions = {},
): string {
  const netlist = parsePspice(source, options.parse)
  const targetDialect = options.serialize?.dialect ?? "ngspice"
  if (targetDialect !== "pspice") {
    normalizePspiceCards(netlist.cards, true)
  }

  return netlist.getString({
    dialect: "ngspice",
    ...options.serialize,
  })
}

export type { SpiceNetlist }
