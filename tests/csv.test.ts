import assert from "node:assert/strict";
import test from "node:test";
import { buildCsv, escapeCsvCell } from "../src/lib/csv";

test("CSV cells quote separators, line breaks, and embedded quotes", () => {
  assert.equal(escapeCsvCell('A, "quoted"\nname'), '"A, ""quoted""\nname"');
});

test("CSV cells neutralize spreadsheet formula prefixes", () => {
  for (const prefix of ["=", "+", "-", "@"]) {
    assert.equal(escapeCsvCell(`${prefix}1+1`), '"' + "'" + `${prefix}1+1` + '"');
  }
});

test("CSV rows use CRLF separators and preserve numeric zero", () => {
  assert.equal(buildCsv([["Project", "Total"], ["Site", 0]]), '"Project","Total"\r\n"Site","0"');
});
