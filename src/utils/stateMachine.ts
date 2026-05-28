import { Status } from '@prisma/client';

const validTransitions: Record<Status, Status[]> = {
  NEW: ['CONTACTED', 'LOST'],
  CONTACTED: ['QUALIFIED', 'LOST'],
  QUALIFIED: ['CONVERTED', 'LOST'],
  CONVERTED: [], // Terminal
  LOST: []       // Terminal
};

export const isValidTransition = (currentStatus: Status, newStatus: Status): boolean => {
  return validTransitions[currentStatus].includes(newStatus);
};
