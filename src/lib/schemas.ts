import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80),
  email: z.string().trim().email("Enter a valid email address.").max(254),
  password: z.string().min(8, "Use at least 8 characters.").max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(254),
  password: z.string().min(1, "Enter your password.").max(100),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80),
  email: z.string().trim().email("Enter a valid email address.").max(254),
  currentPassword: z.string().max(100).optional().default(""),
  newPassword: z.union([
    z.string().min(8, "Use at least 8 characters.").max(100),
    z.literal(""),
  ]).optional().default(""),
}).refine((profile) => !profile.newPassword || Boolean(profile.currentPassword), {
  message: "Enter your current password to change your password.",
  path: ["currentPassword"],
});

export const clientSchema = z.object({
  name: z.string().trim().min(1, "Enter the client's name.").max(120),
  email: z.string().trim().email("Enter a valid email address.").max(254),
  phone: z.string().trim().max(40).default(""),
  companyName: z.string().trim().max(120).default(""),
  website: z.string().trim().max(300).default(""),
  address: z.string().trim().max(500).default(""),
  notes: z.string().trim().max(2000).default(""),
});

export const projectSchema = z
  .object({
    title: z.string().trim().min(1, "Enter a project title.").max(160),
    description: z.string().trim().max(3000).default(""),
    clientId: z.string().refine((value) => /^[a-f\d]{24}$/i.test(value), "Choose a client."),
    budget: z.coerce.number().finite().min(0, "Budget cannot be negative.").multipleOf(0.01),
    agreedAmount: z.coerce.number().finite().min(0, "Agreed amount cannot be negative.").multipleOf(0.01),
    startDate: z.coerce.date(),
    deadline: z.coerce.date(),
    priority: z.enum(["Low", "Medium", "High"]),
    status: z.enum(["Planning", "In Progress", "On Hold", "Completed", "Cancelled"]),
  })
  .refine((project) => project.deadline >= project.startDate, {
    message: "Deadline must be on or after the start date.",
    path: ["deadline"],
  });

export const projectStatusSchema = z.object({
  status: z.enum(["Planning", "In Progress", "On Hold", "Completed", "Cancelled"]),
});

export const taskSchema = z.object({
  title: z.string().trim().min(1, "Enter a task title.").max(160),
  description: z.string().trim().max(3000).default(""),
  projectId: z.string().refine((value) => /^[a-f\d]{24}$/i.test(value), "Choose a project."),
  deadline: z.coerce.date(),
  priority: z.enum(["Low", "Medium", "High"]),
  status: z.enum(["To Do", "In Progress", "Completed"]),
  isMilestone: z.boolean().default(false),
});

export const taskStatusSchema = z.object({
  status: z.enum(["To Do", "In Progress", "Completed"]),
});

const externalUrlSchema = z
  .string()
  .trim()
  .max(2000)
  .refine((value) => {
    if (!value) return true;
    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:";
    } catch {
      return false;
    }
  }, "Enter a valid http or https link.");

export const deliverableSchema = z.object({
  title: z.string().trim().min(1, "Enter a deliverable title.").max(160),
  description: z.string().trim().max(3000).default(""),
  projectId: z.string().refine((value) => /^[a-f\d]{24}$/i.test(value), "Choose a project."),
  submissionDate: z.preprocess(
    (value) => (value === "" || value === undefined ? null : value),
    z.coerce.date().nullable(),
  ),
  fileUrl: externalUrlSchema.default(""),
  status: z.enum(["Pending", "Submitted", "Approved", "Revision Required"]),
});

export const deliverableStatusSchema = z.object({
  status: z.enum(["Pending", "Submitted", "Approved", "Revision Required"]),
});

export const paymentSchema = z.object({
  projectId: z.string().refine((value) => /^[a-f\d]{24}$/i.test(value), "Choose a project."),
  amount: z.coerce.number().finite().min(0.01, "Payment must be greater than zero.").multipleOf(0.01),
  paymentDate: z.coerce.date(),
  paymentMethod: z.enum(["Bank Transfer", "UPI", "Cash", "Other"]),
  paymentType: z.enum(["Advance", "Milestone Payment", "Final Payment", "Other"]),
  transactionReference: z.string().trim().max(200).default(""),
  notes: z.string().trim().max(1000).default(""),
});
