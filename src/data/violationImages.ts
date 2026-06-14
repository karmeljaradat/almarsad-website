import v1 from '@/assets/violation-1.jpg';
import v2 from '@/assets/violation-2.jpg';
import v3 from '@/assets/violation-3.jpg';
import v4 from '@/assets/violation-4.jpg';
import v5 from '@/assets/violation-5.jpg';
import type { ViolationType } from '@/data/mockData';

const violationImagesByType: Record<ViolationType, string> = {
  Bombing:            v1,
  Arrest:             v2,
  Demolition:         v3,
  ForcedDisplacement: v4,
  Siege:              v5,
  Killing:            v1,
};

export const getViolationImage = (type: string): string => {
  return violationImagesByType[type as ViolationType] ?? v1;
};

export const violationImages = [v1, v2, v3, v4, v5];