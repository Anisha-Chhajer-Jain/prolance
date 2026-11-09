import { model, models, Schema } from "mongoose";

export const projectStatuses = [
  "Planning",
  "In Progress",
  "On Hold",
  "Completed",
  "Cancelled",
] as const;
export const priorities = ["Low", "Medium", "High"] as const;

const projectSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, default: "", maxlength: 3000 },
    clientId: { type: Schema.Types.ObjectId, ref: "Client", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    budget: { type: Number, required: true, min: 0 },
    agreedAmount: { type: Number, required: true, min: 0 },
    receivedAmount: { type: Number, default: 0, min: 0, select: false },
    startDate: { type: Date, required: true },
    deadline: { type: Date, required: true, index: true },
    priority: { type: String, enum: priorities, default: "Medium" },
    status: { type: String, enum: projectStatuses, default: "Planning", index: true },
  },
  { timestamps: true },
);

projectSchema.index({ userId: 1, title: 1 });
projectSchema.index({ userId: 1, status: 1, deadline: 1 });

const Project = models.Project || model("Project", projectSchema);

export default Project;
