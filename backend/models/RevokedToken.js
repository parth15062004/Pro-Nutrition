import mongoose from "mongoose";

const revokedTokenSchema = new mongoose.Schema(
  {
    jti: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    expiresAt: {
      type: Date,
      required: true
    },
    reason: {
      type: String,
      default: "logout"
    }
  },
  {
    timestamps: true
  }
);

// TTL index to automatically purge expired revoked tokens from MongoDB
revokedTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const RevokedToken = mongoose.model("RevokedToken", revokedTokenSchema);

export default RevokedToken;
