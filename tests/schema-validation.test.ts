import assert from "node:assert/strict";
import test from "node:test";
import {
  clientSchema,
  deliverableSchema,
  deliverableStatusSchema,
  projectStatusSchema,
  taskSchema,
  taskStatusSchema,
} from "../src/lib/schemas";

test("client details are trimmed and optional fields receive safe defaults", () => {
  const result = clientSchema.parse({ name: "  Jamie Lee  ", email: "jamie@example.com" });

  assert.equal(result.name, "Jamie Lee");
  assert.equal(result.companyName, "");
  assert.equal(clientSchema.safeParse({ name: "Jamie", email: "not-an-email" }).success, false);
});

test("tasks require a valid project and supported status", () => {
  const task = {
    title: "Review draft",
    projectId: "507f1f77bcf86cd799439011",
    deadline: "2026-03-10",
    priority: "High",
    status: "To Do",
  };

  assert.equal(taskSchema.safeParse(task).success, true);
  assert.equal(taskSchema.safeParse({ ...task, projectId: "invalid" }).success, false);
  assert.equal(taskSchema.safeParse({ ...task, status: "Blocked" }).success, false);
});

test("deliverable dates can be empty and status schemas reject unknown values", () => {
  const deliverable = {
    title: "Final design",
    projectId: "507f1f77bcf86cd799439011",
    submissionDate: "",
    fileUrl: "",
    status: "Pending",
  };

  assert.equal(deliverableSchema.parse(deliverable).submissionDate, null);
  assert.equal(deliverableStatusSchema.safeParse({ status: "Archived" }).success, false);
  assert.equal(projectStatusSchema.safeParse({ status: "Unknown" }).success, false);
  assert.equal(taskStatusSchema.safeParse({ status: "Blocked" }).success, false);
});
