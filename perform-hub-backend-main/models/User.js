import mongoose from "mongoose"
import bcrypt from "bcryptjs"
import { normalizeText } from "../utils/text.js"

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
    // ---- For finding and ordering artists (never shown; see utils/ranking.js) ----
    // City and name + description, lowercase without diacritics, so
    // "chisinau" finds "Chișinău"
    cityKey: { type: String, select: false },
    searchText: { type: String, select: false },
    // The "Recomandate" order: ready artists first, then by score
    ranking: {
      type: { score: Number, ready: Boolean, computedAt: Date },
      select: false,
    },
  },
  { timestamps: true },
)

// The artists list: recommended order, newest first (both ending in _id, as
// the routes' sort does, so pages come straight from the index), and filters
userSchema.index({ role: 1, "ranking.ready": -1, "ranking.score": -1, createdAt: -1, _id: 1 })
userSchema.index({ role: 1, createdAt: -1, _id: -1 })
userSchema.index({ role: 1, genre: 1 })
userSchema.index({ role: 1, cityKey: 1 })
userSchema.index({ "availability.date": 1 })

// Keeps the search fields in step with the profile
userSchema.pre("save", function () {
  if (this.isNew || this.isModified("location")) this.cityKey = normalizeText(this.location)
  if (this.isNew || this.isModified("name") || this.isModified("bio")) {
    this.searchText = normalizeText(`${this.name} ${this.bio || ""}`)
  }
})

// Hash password before saving (an error here stops the save)
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return

  const salt = await bcrypt.genSalt(10)
  this.password = await bcrypt.hash(this.password, salt)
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
  delete user.cityKey
  delete user.searchText
  delete user.ranking
  return user
}

const User = mongoose.model("User", userSchema)

export default User
