import mongoose from 'mongoose';
const addressSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  nickname: { type: String, required: true, trim: true, maxlength: 40 },
  type: { type: String, enum: ['Home','Work','Other'], default: 'Home' },
  street: { type: String, required: true, trim: true },
  suite: { type: String, trim: true, default: '' },
  city: { type: String, trim: true, default: '' },
  governorate: { type: String, trim: true, default: '' },
  zip: { type: String, trim: true, default: '' },
  isDefault: { type: Boolean, default: false }
}, { timestamps: true });
export default mongoose.model('Address', addressSchema);
