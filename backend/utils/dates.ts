export const formatDate = (date: Date = new Date()): string => {
  return date.toISOString().split('T')[0];
};

export const formatDateTime = (date: Date = new Date()): string => {
  return date.toISOString().replace('T', ' ').substring(0, 19);
};

export const addDays = (date: Date, days: number): Date => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

export const isDateWithinDays = (dateString: string, days: number): boolean => {
  const targetDate = new Date(dateString);
  const now = new Date();
  const diffTime = targetDate.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays >= 0 && diffDays <= days;
};

export const isDatePast = (dateString: string): boolean => {
  const targetDate = new Date(dateString);
  const now = new Date();
  return targetDate.getTime() < now.getTime();
};
