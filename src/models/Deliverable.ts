import { model, models, Schema } from "mongoose";

export const deliverableStatuses = [
  "Pending",
  "Submitted",
  "Approved",
  "Revision Required",
] as const;

const historySchema = new Schema(
  {
    status: { type: String, enum: deliverableStatuses, required: true },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const deliverableSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, default: "", maxlength: 3000 },
    projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    submissionDate: { type: Date, default: null },
    fileUrl: { type: String, trim: true, default: "" },
    status: { type: String, enum: deliverableStatuses, default: "Pending" },
    history: { type: [historySchema], default: [] },
  },
  { timestamps: true },
);

const Deliverable = models.Deliverable || model("Deliverable", deliverableSchema);

export default Deliverable;
