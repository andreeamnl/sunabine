import mongoose from "mongoose"
import bcrypt from "bcryptjs"

const timeSlotSchema = new mongoose.Schema({
  start: {
    type: String,
    required: true,
  },
  end: {
    type: String,
    required: true,
  },
})

const availabilitySchema = new mongoose.Schema({
  date: {
    type: String, // Store as YYYY-MM-DD
    required: true,
  },
  timeSlots: [timeSlotSchema],
})

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: true,
    },
    // Password reset: only a SHA-256 hash of the emailed link's token is
    // stored, so a database leak can't be used to reset passwords
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    // Logins from before this moment stop working (set when the password changes)
    passwordChangedAt: { type: Date },
    role: {
      type: String,
      enum: ["client", "performer"],
      default: "client",
    },
    genre: {
      type: String,
      trim: true,
    },
    location: {
      type: String,
      trim: true,
    },
    bio: {
      type: String,
    },
    phone: {
      type: String,
      trim: true,
    },
    profileImage: {
      type: String,
    },
    bannerImage: {
      type: String,
    },
    media: [
      {
        type: {
          type: String,
          enum: ["image", "video"],
          required: true,
        },
        url: {
          type: String,
          required: true,
        },
      },
    ],
    availability: {
      type: [mongoose.Schema.Types.Mixed], // Can be string or object with date and timeSlots
      default: [],
    },
    performanceType: {
      type: String,
      default: "Live Music",
    },
    groupSize: {
      type: Number,
      default: 1,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
)

// Hash password before saving
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next()

  try {
    const salt = await bcrypt.genSalt(10)
    this.password = await bcrypt.hash(this.password, salt)
    next()
  } catch (error) {
    next(error)
  }
})

// Method to compare passwords
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password)
}

// What the API returns for a user: never the password or reset details
userSchema.methods.toJSON = function () {
  const user = this.toObject()
  delete user.password
  delete user.passwordResetTokenHash
  delete user.passwordResetExpires
  delete user.passwordChangedAt
  return user
}

const User = mongoose.model("User", userSchema)

export default User
