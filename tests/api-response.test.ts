import assert from "node:assert/strict";
import test from "node:test";
import { errorResponse } from "../src/lib/api-response";

test("malformed JSON request bodies return a client error", async () => {
  const response = errorResponse(new SyntaxError("Unexpected token"));

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: "Request body must be valid JSON." });
});
