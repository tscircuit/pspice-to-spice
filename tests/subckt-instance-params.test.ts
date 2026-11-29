import { expect, test } from "bun:test"
import { parsePspice, pspiceToSpice } from "lib/index"

test("converts PSpice X subcircuit PARAMS: syntax into ngspice instance parameters", () => {
  const source = [
    "PSpice parameterized subckt",
    ".SUBCKT GAIN_STAGE in out PARAMS: K=1",
    "E1 out 0 VALUE = { V(in) * K }",
    ".ENDS GAIN_STAGE",
    "X1 in out GAIN_STAGE PARAMS: K={2 + 2} M=3",
    "V1 in 0 DC 2",
    ".OP",
    ".END",
    "",
  ].join("\n")

  const netlist = parsePspice(source)
  const instance = netlist.findElement("X1")
  expect(instance?.nodes.map((node) => node.name)).toEqual(["in", "out"])
  expect(instance && "subckt" in instance ? instance.subckt : undefined).toBe(
    "GAIN_STAGE",
  )
  expect(netlist.getString({ dialect: "pspice" })).toBe(source)

  expect(pspiceToSpice(source)).toBe(
    source.replace(
      "X1 in out GAIN_STAGE PARAMS: K={2 + 2} M=3",
      "X1 in out GAIN_STAGE K={2 + 2} M=3",
    ),
  )
})
