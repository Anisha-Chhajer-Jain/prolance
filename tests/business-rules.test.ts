import assert from "node:assert/strict";
import test from "node:test";
import { calculateOutstanding, calculateProgress, sumMoney } from "../src/lib/calculations";
import { formatDateOnly, getLocalDateInputValue } from "../src/lib/dates";
import { formatCurrency } from "../src/lib/formatters";
import { deliverableSchema, paymentSchema, profileSchema, projectSchema, registerSchema } from "../src/lib/schemas";

test("task progress is calculated from completed tasks", () => {
  assert.equal(calculateProgress(10, 5), 50);
  assert.equal(calculateProgress(3, 2), 67);
  assert.equal(calculateProgress(0, 0), 0);
});

test("outstanding balance never becomes negative", () => {
  assert.equal(calculateOutstanding(1000, 250), 750);
  assert.equal(calculateOutstanding(1000, 1200), 0);
  assert.equal(calculateOutstanding(1, 0.9), 0.1);
});

test("money sums use integer cents to avoid floating-point drift", () => {
  assert.equal(sumMoney([0.1, 0.2, 0.3]), 0.6);
});

test("currency formatting preserves paise in financial summaries", () => {
  assert.match(formatCurrency(1250.5), /1,250\.50/);
});

test("date inputs use the user's local calendar date", () => {
  assert.equal(getLocalDateInputValue(new Date(2026, 2, 10, 23, 59)), "2026-03-10");
});

test("stored date-only values format consistently in UTC", () => {
  assert.equal(
    formatDateOnly("2026-03-10T00:00:00.000Z"),
    formatDateOnly("2026-03-10T23:59:59.999Z"),
  );
});

test("registration requires a valid email and strong-enough password", () => {
  assert.equal(registerSchema.safeParse({ name: "Alex Doe", email: "alex@example.com", password: "password123" }).success, true);
  assert.equal(registerSchema.safeParse({ name: "A", email: "nope", password: "short" }).success, false);
});

test("profile settings accept an unchanged password and require the current password for a change", () => {
  const profile = { name: "Alex Doe", email: "alex@example.com", currentPassword: "", newPassword: "" };
  assert.equal(profileSchema.safeParse(profile).success, true);
  assert.equal(profileSchema.safeParse({ ...profile, newPassword: "newpassword123" }).success, false);
  assert.equal(profileSchema.safeParse({
    ...profile,
    currentPassword: "oldpassword",
    newPassword: "newpassword123",
  }).success, true);
});

test("projects cannot have negative money or a deadline before the start date", () => {
  const project = {
    title: "Website",
    clientId: "507f1f77bcf86cd799439011",
    budget: 1200,
    agreedAmount: 1000,
    startDate: "2026-03-10",
    deadline: "2026-03-09",
    priority: "High",
    status: "Planning",
  };
  assert.equal(projectSchema.safeParse(project).success, false);
  assert.equal(projectSchema.safeParse({ ...project, budget: -1, deadline: "2026-03-10" }).success, false);
});

test("payment amounts must be positive and use currency precision", () => {
  const payment = {
    projectId: "507f1f77bcf86cd799439011",
    amount: 0.29,
    paymentDate: "2026-03-10",
    paymentMethod: "UPI",
    paymentType: "Advance",
  };
  assert.equal(paymentSchema.safeParse(payment).success, true);
  assert.equal(paymentSchema.safeParse({ ...payment, amount: -1 }).success, false);
  assert.equal(paymentSchema.safeParse({ ...payment, amount: 1.234 }).success, false);
});

test("deliverable links allow http(s) links and reject unsafe protocols", () => {
  const deliverable = {
    title: "Design file",
    projectId: "507f1f77bcf86cd799439011",
    status: "Pending",
    fileUrl: "https://example.com/design.pdf",
  };
  assert.equal(deliverableSchema.safeParse(deliverable).success, true);
  assert.equal(deliverableSchema.safeParse({ ...deliverable, fileUrl: "javascript:alert(1)" }).success, false);
});
