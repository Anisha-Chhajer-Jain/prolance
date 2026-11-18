import assert from "node:assert/strict";
import test from "node:test";
import { errorResponse } from "../src/lib/api-response";
import { registerSchema } from "../src/lib/schemas";

test("malformed JSON request bodies return a client error", async () => {
  const response = errorResponse(new SyntaxError("Unexpected token"));

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: "Request body must be valid JSON." });
});

test("validation errors return field-specific guidance", async () => {
  const result = registerSchema.safeParse({ name: "A", email: "invalid", password: "short" });
  assert.equal(result.success, false);
  if (result.success) return;

  const response = errorResponse(result.error);
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.error, "Please check the form fields.");
  assert.ok(body.details.email);
  assert.ok(body.details.password);
});

test("duplicate account errors return conflict status", async () => {
  const response = errorResponse(new Error("E11000 duplicate key error"));

  assert.equal(response.status, 409);
  assert.deepEqual(await response.json(), { error: "An account with this email already exists." });
});
