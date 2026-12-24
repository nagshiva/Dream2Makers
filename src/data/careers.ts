export const careers = {
  heading:"Don't Just Look for Opportunities. Create Them.",
  intro:['At Dream2Makers, we believe great things are built by people who are curious, passionate and willing to turn ideas into reality.', 'We are building a team of creative thinkers, developers, designers and problem-solvers who want to work on meaningful projects across games, immersive technologies and software innovation.', "If you enjoy learning, experimenting and building things, we'd love to hear from you."],
  reasons:['Build Real Products', 'Learn by Doing', 'Explore Different Domains', 'Grow Together'],
  areas:[
    ['Development & Engineering',['Unity Developers','Game Developers','Software Developers','VR Developers','Technical Research Interns']],
    ['Design & Creative',['3D Artists','Game Designers','UI/UX Designers','Graphic Designers','Video Editors']],
    ['Business & Operations',['Business Development','Marketing & Content','Operations Coordination','Community Management']]
  ],
  who:'Whether you are an experienced professional, a student, a recent graduate or an independent creator, we value people who are willing to learn, contribute and take ownership of their work.',
  ctaHeading:'Interested in Building With Us?', cta:'Tell us about yourself, your skills and the kind of work you would love to contribute to.'
};

export interface JobPosting {
  slug: string;
  title: string;
  department: string;
  location: string;
  employmentType: string;
  salaryPackage: string;
  published: boolean;
  summary: string;
  description: string;
}

export const jobs: JobPosting[] = [];
