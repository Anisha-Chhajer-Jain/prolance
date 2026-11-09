import { model, models, Schema } from "mongoose";

const clientSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, trim: true, default: "" },
    companyName: { type: String, trim: true, default: "" },
    website: { type: String, trim: true, default: "" },
    address: { type: String, trim: true, default: "" },
    notes: { type: String, trim: true, default: "" },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  },
  { timestamps: true },
);

clientSchema.index({ userId: 1, name: 1 });
clientSchema.index({ userId: 1, email: 1 });
clientSchema.index({ userId: 1, companyName: 1 });

const Client = models.Client || model("Client", clientSchema);

export default Client;
