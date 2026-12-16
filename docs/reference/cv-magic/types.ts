export interface Experience {
  company: string;
  position: string;
  period: string;
  description: string;
}

export interface Education {
  school: string;
  degree: string;
  year: string;
}

export type CVStyle = 'modern' | 'classic' | 'minimalist' | 'elegant' | 'creative' | 'executive' | 'technical' | 'compact';

export type PaperSize = 'A4' | 'A3';

export interface CVData {
  photo: string;
  firstName: string;
  lastName: string;
  jobTitle: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  summary: string;
  experiences: Experience[];
  education: Education[];
  skills: string;
  itTools: string;
  softSkills: string;
  languages: string;
  interests: string;
  style: CVStyle;
  primaryColor: string;
  paperSize: PaperSize;
  fontSize: number;
  presentation?: string;
}
