import { model, models, Schema } from "mongoose";
import { priorities } from "./Project";

export const taskStatuses = ["To Do", "In Progress", "Completed"] as const;

const taskSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, default: "", maxlength: 3000 },
    projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    deadline: { type: Date, required: true, index: true },
    priority: { type: String, enum: priorities, default: "Medium" },
    status: { type: String, enum: taskStatuses, default: "To Do", index: true },
    isMilestone: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

taskSchema.index({ userId: 1, status: 1, deadline: 1 });

const Task = models.Task || model("Task", taskSchema);

export default Task;
