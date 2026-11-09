import { model, models, Schema } from "mongoose";

export const paymentMethods = ["Bank Transfer", "UPI", "Cash", "Other"] as const;
export const paymentTypes = [
  "Advance",
  "Milestone Payment",
  "Final Payment",
  "Other",
] as const;

const paymentSchema = new Schema(
  {
    projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    clientId: { type: Schema.Types.ObjectId, ref: "Client", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    amount: { type: Number, required: true, min: 0.01 },
    paymentDate: { type: Date, required: true, index: true },
    paymentMethod: { type: String, enum: paymentMethods, required: true },
    paymentType: { type: String, enum: paymentTypes, required: true },
    transactionReference: { type: String, trim: true, default: "" },
    notes: { type: String, trim: true, default: "", maxlength: 1000 },
  },
  { timestamps: true },
);

paymentSchema.index({ userId: 1, paymentDate: -1 });

const Payment = models.Payment || model("Payment", paymentSchema);

export default Payment;
