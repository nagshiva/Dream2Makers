import { company } from '../data/company.ts';
import { navigation } from '../data/navigation.ts';
import { divisionPage, divisions } from '../data/divisions.ts';
import { projectPage, categories, projects } from '../data/projects.ts';
import { researchPage, domains, researchEntries } from '../data/research.ts';
import { careers, jobs } from '../data/careers.ts';
import { contact } from '../data/contact.ts';
import { freshState } from './model.mjs';
export const seed = freshState({company,navigation,divisionPage,divisions,projectPage,categories,projects,researchPage,domains,researchEntries,careers,jobs,contact});

seed.media = [
  {
    "src": "/images/build-escape.webp",
    "name": "Build Escape",
    "type": "image",
    "size": 35236
  },
  {
    "src": "/images/chaos-courier.webp",
    "name": "Chaos Courier",
    "type": "image",
    "size": 117990
  },
  {
    "src": "/images/code-visualization.webp",
    "name": "Code Visualization",
    "type": "image",
    "size": 28862
  },
  {
    "src": "/images/division-labs.webp",
    "name": "Division Labs",
    "type": "image",
    "size": 54638
  },
  {
    "src": "/images/division-studios.webp",
    "name": "Division Studios",
    "type": "image",
    "size": 70218
  },
  {
    "src": "/images/division-vr.webp",
    "name": "Division Vr",
    "type": "image",
    "size": 18456
  },
  {
    "src": "/images/electrical-safety.webp",
    "name": "Electrical Safety",
    "type": "image",
    "size": 60618
  },
  {
    "src": "/images/hero-mobile.webp",
    "name": "Hero Mobile",
    "type": "image",
    "size": 36318
  },
  {
    "src": "/images/hero.webp",
    "name": "Hero",
    "type": "image",
    "size": 119822
  },
  {
    "src": "/images/research-workbench.webp",
    "name": "Research Workbench",
    "type": "image",
    "size": 59554
  }
];
