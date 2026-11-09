import { model, models, Schema } from "mongoose";

const activitySchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: "Project", default: null },
    clientId: { type: Schema.Types.ObjectId, ref: "Client", default: null },
    action: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, required: true, trim: true, maxlength: 300 },
  },
  { timestamps: true },
);

activitySchema.index({ userId: 1, createdAt: -1 });

const Activity = models.Activity || model("Activity", activitySchema);

export default Activity;
