import { CounterModel } from './lrNumber';

export const generateNextTicketNumber = async (): Promise<string> => {
  const currentYear = new Date().getFullYear();
  const counterId = `ticket_${currentYear}`;

  const counter = await CounterModel.findByIdAndUpdate(
    counterId,
    { $inc: { seq: 1 } },
    { returnDocument: 'after', upsert: true }
  );

  const paddedSeq = String(counter.seq).padStart(4, '0');
  return `TKT-${currentYear}-${paddedSeq}`;
};
