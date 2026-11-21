import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import mongoose, { Types } from "mongoose";
import { connectToDatabase } from "../src/lib/mongodb";
import Activity from "../src/models/Activity";
import Client from "../src/models/Client";
import Deliverable from "../src/models/Deliverable";
import Payment from "../src/models/Payment";
import Project from "../src/models/Project";
import Task from "../src/models/Task";
import User from "../src/models/User";

type SeedClient = { _id: Types.ObjectId; name: string };
type SeedProject = { _id: Types.ObjectId; title: string; clientId: Types.ObjectId };
type SeedTask = { _id: Types.ObjectId; title: string; status: string; projectId: Types.ObjectId };
type SeedDeliverable = { _id: Types.ObjectId; title: string; projectId: Types.ObjectId };

dotenv.config({ path: ".env.local" });
dotenv.config();

function daysFromToday(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

async function seed() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("The development seed cannot run in production.");
  }
  if (!process.env.MONGODB_URI) {
    throw new Error("Set MONGODB_URI in .env.local before running the seed.");
  }
  await connectToDatabase();

  const email = "workspace@prolance.local";
  const previousUser = await User.findOne({ email });
  if (previousUser) {
    await Promise.all([
      Activity.deleteMany({ userId: previousUser._id }),
      Payment.deleteMany({ userId: previousUser._id }),
      Deliverable.deleteMany({ userId: previousUser._id }),
      Task.deleteMany({ userId: previousUser._id }),
      Project.deleteMany({ userId: previousUser._id }),
      Client.deleteMany({ userId: previousUser._id }),
      previousUser.deleteOne(),
    ]);
  }

  const user = await User.create({
    name: "Prolance Workspace",
    email,
    password: await bcrypt.hash(randomUUID(), 12),
  });
  const userId = user._id;

  const clientInputs = [
    ["Aarav Mehta", "aarav@example.com", "Northstar Studio"],
    ["Nisha Patel", "nisha@example.com", "Greenline Foods"],
    ["Rohan Shah", "rohan@example.com", "Rohan Shah Consulting"],
    ["Meera Iyer", "meera@example.com", "BrightPath Education"],
    ["Kabir Verma", "kabir@example.com", "Verma Retail"],
  ];
  const clients: SeedClient[] = await Client.create(
    clientInputs.map(([name, emailAddress, companyName], index) => ({
      name,
      email: emailAddress,
      companyName,
      phone: `+91 90000 1000${index}`,
      website: "",
      address: "",
      notes: "Development demo record. Safe to edit or delete.",
      userId,
    })),
  );

  const statuses = ["In Progress", "Planning", "Completed", "On Hold", "In Progress", "Completed", "Planning", "In Progress", "Cancelled", "Completed"];
  const priorities = ["High", "Medium", "Low", "High", "Medium", "Low", "Medium", "High", "Low", "Medium"];
  const projects: SeedProject[] = await Project.create(
    Array.from({ length: 10 }, (_, index) => ({
      title: [
        "Northstar Brand Website",
        "Greenline Product Catalogue",
        "Consulting Landing Page",
        "BrightPath Course Portal",
        "Retail Inventory Dashboard",
        "Studio Portfolio Refresh",
        "Food Ordering Prototype",
        "Customer Insights Report",
        "Seasonal Campaign Page",
        "Education Newsletter",
      ][index],
      description: "A sample project to demonstrate the project workspace and progress tracking.",
      clientId: clients[index % clients.length]._id,
      userId,
      budget: 40000 + index * 5000,
      agreedAmount: 35000 + index * 4000,
      receivedAmount: 0,
      startDate: daysFromToday(-20 + index),
      deadline: daysFromToday([-3, 2, 20, 6, 12, -8, 24, 4, 18, -1][index]),
      priority: priorities[index],
      status: statuses[index],
    })),
  );

  const taskInputs = projects.flatMap((project, projectIndex) =>
    Array.from({ length: 4 }, (_, taskIndex) => {
      const completed = taskIndex < (projectIndex % 4);
      const deadlineOffset = projectIndex === 0 && taskIndex === 3 ? -2 : taskIndex - 1;
      return {
        title: [
          "Confirm project requirements",
          "Prepare the first draft",
          "Review client feedback",
          "Deliver final files",
        ][taskIndex],
        description: "A sample task included for development and evaluation.",
        projectId: project._id,
        userId,
        deadline: daysFromToday(deadlineOffset + projectIndex),
        priority: priorities[(projectIndex + taskIndex) % priorities.length],
        status: completed ? "Completed" : taskIndex === 2 ? "In Progress" : "To Do",
        isMilestone: taskIndex === 3,
        completedAt: completed ? daysFromToday(-taskIndex - 1) : null,
      };
    }),
  );
  const tasks: SeedTask[] = await Task.create(taskInputs);

  const deliverableStatuses = ["Approved", "Submitted", "Revision Required", "Pending", "Approved", "Submitted"];
  const deliverables: SeedDeliverable[] = await Deliverable.create(
    Array.from({ length: 6 }, (_, index) => {
      const status = deliverableStatuses[index];
      return {
        title: ["Wireframes", "Home page draft", "Brand guide", "Course outline", "Prototype build", "Final handoff"][index],
        description: "Sample deliverable for development and evaluation.",
        projectId: projects[index]._id,
        userId,
        submissionDate: index < 3 ? daysFromToday(-index - 1) : null,
        fileUrl: "",
        status,
        history: [{ status, changedAt: daysFromToday(-index) }],
      };
    }),
  );
  const paymentInputs = projects.slice(0, 6).map((project, index) => ({
    projectId: project._id,
    clientId: project.clientId,
    userId,
    amount: 5000 + index * 500,
    paymentDate: daysFromToday(-index * 10),
    paymentMethod: ["UPI", "Bank Transfer", "Cash", "Other"][index % 4],
    paymentType: ["Advance", "Milestone Payment", "Final Payment", "Other"][index % 4],
    transactionReference: `DEMO-${index + 1}`,
    notes: "Sample manual payment record.",
  }));
  await Payment.create(paymentInputs);
  await Promise.all(
    paymentInputs.map((payment) =>
      Project.updateOne({ _id: payment.projectId, userId }, { $inc: { receivedAmount: payment.amount } }),
    ),
  );

  const activityInputs = [
    ...clients.map((client) => ({
      userId,
      clientId: client._id,
      action: "Client created",
      description: `Added ${client.name} as a client.`,
    })),
    ...projects.map((project) => ({
      userId,
      projectId: project._id,
      clientId: project.clientId,
      action: "Project created",
      description: `Created the project ${project.title}.`,
    })),
    ...tasks.filter((task) => task.status === "Completed").slice(0, 5).map((task) => ({
      userId,
      projectId: task.projectId,
      action: "Task completed",
      description: `Completed ${task.title}.`,
    })),
    ...deliverables.slice(0, 2).map((deliverable) => ({
      userId,
      projectId: deliverable.projectId,
      action: "Deliverable created",
      description: `Added ${deliverable.title}.`,
    })),
    ...paymentInputs.slice(0, 3).map((payment) => ({
      userId,
      projectId: payment.projectId,
      clientId: payment.clientId,
      action: "Payment recorded",
      description: `Recorded a manual payment of ${payment.amount}.`,
    })),
  ];
  await Activity.create(activityInputs);

  console.log("Development seed complete.");
  console.log(`Demo login: ${email}`);
  console.log("Demo password: ProlanceDemo123!");
  console.log(`Created ${clients.length} clients, ${projects.length} projects, ${tasks.length} tasks, ${deliverables.length} deliverables, and ${paymentInputs.length} payments.`);
  await mongoose.disconnect();
}

seed().catch(async (error: unknown) => {
  console.error("Development seed failed:", error);
  await mongoose.disconnect();
  process.exitCode = 1;
});
