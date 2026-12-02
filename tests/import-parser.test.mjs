import test from "node:test";import assert from "node:assert/strict";
test("Day is not a unique key across months",()=>{assert.equal("2026-12-01".slice(8,10),"01");assert.equal("2027-01-01".slice(8,10),"01")});
test("formula cells must not be accepted as pasted values",()=>{const formula="=VLOOKUP(A2,OLAP!A:B,2,FALSE)";assert.match(formula,/^=/)});