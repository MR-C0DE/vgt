import mongoose from 'mongoose';

const MessageSchema = new mongoose.Schema({
  firstname: { type: String, required: true, maxlength: 80 },
  lastname: { type: String, required: true, maxlength: 80 },
  email: { type: String, required: true, maxlength: 254 },
  telephone: { type: String, maxlength: 40 },
  objet: { type: String, required: true, maxlength: 160 },
  message: { type: String, required: true, maxlength: 5000 },
  date: { type: Date, default: Date.now },
  state: { type: String, enum: ['read', 'no-read'], default: 'no-read' },
  submissionKey: { type: String, select: false },
});

MessageSchema.index({ email: 1, date: -1 });
MessageSchema.index({ submissionKey: 1 }, { unique: true, sparse: true });

export default mongoose.models.Message || mongoose.model('Message', MessageSchema);
