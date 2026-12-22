import {
  Activity,
  Baby,
  Bone,
  Brain,
  Ear,
  Eye,
  Flower2,
  HeartPulse,
  ShieldPlus,
  Smile,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import type { DepartmentIconName } from '../types';

interface DepartmentIconProps {
  name: DepartmentIconName;
  className?: string;
}

export function DepartmentIcon({ name, className = 'h-5 w-5' }: DepartmentIconProps) {
  switch (name) {
    case 'HeartPulse':
      return <HeartPulse className={className} aria-hidden="true" />;
    case 'Brain':
      return <Brain className={className} aria-hidden="true" />;
    case 'Bone':
      return <Bone className={className} aria-hidden="true" />;
    case 'Sparkles':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'Baby':
      return <Baby className={className} aria-hidden="true" />;
    case 'Flower2':
      return <Flower2 className={className} aria-hidden="true" />;
    case 'Stethoscope':
      return <Stethoscope className={className} aria-hidden="true" />;
    case 'Smile':
      return <Smile className={className} aria-hidden="true" />;
    case 'Eye':
      return <Eye className={className} aria-hidden="true" />;
    case 'Ear':
      return <Ear className={className} aria-hidden="true" />;
    case 'Activity':
      return <Activity className={className} aria-hidden="true" />;
    case 'ShieldPlus':
      return <ShieldPlus className={className} aria-hidden="true" />;
  }
}
