import mongoose from 'mongoose';

const noteSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, default: 'Untitled' },
    content: { type: String, default: '' },
    tags: [{ type: String }],
    category: { type: String, default: 'General' },
    summary: { type: String },
    actionItems: [{ type: String }],
    isArchived: { type: Boolean, default: false },
    isPublic: { type: Boolean, default: false },
    shareId: { type: String, unique: true, sparse: true },
    aiUsed: { type: Boolean, default: false },
    aiUsageCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('Note', noteSchema);
