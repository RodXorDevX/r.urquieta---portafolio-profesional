export interface Project {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  type: 'software' | 'firmware' | 'hardware' | 'automation' | 'mixed';
  tags: string[];
  specs?: string[];
  metrics?: string;
  interactiveSchema?: string;
  githubUrl?: string;
  demoUrl?: string;
  previewType?: 'chart' | 'plc' | 'centrifuge' | 'license' | 'multimeter';
}

export interface Experience {
  id: string;
  role: string;
  company: string;
  location?: string;
  period: string;
  description: string[];
  technologies: string[];
  type: 'software' | 'hardware' | 'mixed';
}

export interface SkillCategory {
  id: string;
  name: string;
  icon: string;
  skills: { name: string; level: number; note?: string }[];
}

export interface Certification {
  name: string;
  institution: string;
  period?: string;
}
