import mongoose from 'mongoose';

// Auto-increment counter schema for sequential unique numbers
const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 1000 },
});

export const CounterModel = mongoose.model('Counter', counterSchema);

export const generateNextLRNumber = async (stateCode: string = 'MP'): Promise<string> => {
  const currentYear = new Date().getFullYear();
  const counterId = `lr_${stateCode}_${currentYear}`;

  const counter = await CounterModel.findByIdAndUpdate(
    counterId,
    { $inc: { seq: 1 } },
    { returnDocument: 'after', upsert: true }
  );

  const paddedSeq = String(counter.seq).padStart(4, '0');
  return `LR-${stateCode}-${currentYear}-${paddedSeq}`;
};
