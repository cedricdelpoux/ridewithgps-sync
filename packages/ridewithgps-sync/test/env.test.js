import {expect, test} from "vitest"

import {setEnvVariable} from "../lib/env.js"

test("adds a variable", () => {
  expect(setEnvVariable("A=1\n", "B", "2")).toBe("A=1\nB=2\n")
})

test("replaces a variable in place", () => {
  expect(setEnvVariable("A=1\nB=old\nC=3\n", "B", "new")).toBe(
    "A=1\nB=new\nC=3\n"
  )
})

test("creates the content of an empty file", () => {
  expect(setEnvVariable("", "A", "1")).toBe("A=1\n")
})
