export const projectPage = {
  heading:'Our Work. Our Creations.',
  intro:'Every project at Dream2Makers begins with an idea and grows through design, engineering and experimentation.',
  description:'Explore our games, immersive experiences, research prototypes and products across different technology domains.'
};
export const categories = [
  {slug:'all',label:'All Projects'},{slug:'vr',label:'VR & Simulations'},{slug:'games',label:'Games'},{slug:'research',label:'Research & Technology'}
];
type Media = { src:string, alt:string, caption:string, type?:'image'|'video', poster?:string, captions?:string };
type Project = {
  slug:string, title:string, division:string, filter:string, category:string, status:string, published:boolean, featured:boolean,
  summary:string, image:string, alt:string, imageLabel:string, inspiration:string, approach:string, focus:string[],
  platform:string, media:Media[]
};
export const projects: Project[] = [
  {
    slug:'electrical-safety-vr', title:'Electrical Safety VR Simulation', division:'vr', filter:'vr', category:'VR Simulation', status:'Prototype / MVP', published:true, featured:true,
    summary:'An immersive electrical safety learning experience focused on safe isolation and verification procedures.',
    image:'/images/electrical-safety.webp', alt:'Editorial illustration of an electrical switch fitted with an orange isolation lock', imageLabel:'Editorial illustration',
    inspiration:'How can learners explore electrical safety procedures in a simulated environment?',
    approach:'The prototype focuses on bringing safe isolation and verification into a virtual learning experience.',
    focus:['Safe isolation','Verification procedures','Simulation-based learning'],
    platform:'Virtual reality. Hardware and software specifications are awaiting confirmation.',
    media:[]
  },
  {
    slug:'chaos-courier', title:'Chaos Courier', division:'studios', filter:'games', category:'Game', status:'Concept', published:true, featured:true,
    summary:'A proposed game concept exploring unexpected gameplay challenges and creative mechanics.',
    image:'/images/chaos-courier.webp', alt:'Chaos Courier concept art of the sunny market district', imageLabel:'Concept artwork',
    inspiration:'What happens when a familiar delivery becomes an unexpected gameplay challenge?',
    approach:'Explore delivery challenges and creative gameplay mechanics through concept development.',
    focus:['Courier gameplay concepts','Unexpected challenges','Creative mechanics'],
    platform:'The release platform and production technology have yet to be confirmed.',
    media:[{src:'/images/chaos-courier.webp',alt:'The sunny market district in Chaos Courier concept artwork',caption:'Sunny Market District — concept artwork.'}]
  },
  {
    slug:'build-and-escape', title:'Build & Escape', division:'studios', filter:'games', category:'Game', status:'Concept', published:true, featured:false,
    summary:'A proposed interactive game concept combining construction mechanics and escape-oriented challenges.',
    image:'/images/build-escape.webp', alt:'Illustrative architectural puzzle made of stacked modular blocks', imageLabel:'Editorial illustration',
    inspiration:'How might building a structure change the way a player approaches an escape challenge?',
    approach:'Explore the relationship between construction mechanics and escape-oriented play at the concept stage.',
    focus:['Construction mechanics','Escape-oriented challenges'],
    platform:'The release platform and production technology have yet to be confirmed.',
    media:[]
  },
  {
    slug:'code-visualization', title:'Code Visualization Initiative', division:'labs', filter:'research', category:'Research', status:'Research Direction', published:true, featured:false,
    summary:'Exploring interactive approaches to visualising programming concepts, code execution and technical systems.',
    image:'/images/code-visualization.webp', alt:'Illustrative branching model of connected nodes', imageLabel:'Editorial illustration',
    inspiration:'Can a visual representation help learners follow how a program executes?',
    approach:'Explore visual and interactive approaches to communicating programming concepts and technical systems.',
    focus:['Programming concepts','Code execution','Technical systems'],
    platform:'Research direction. Implementation tools and delivery platforms are open.',
    media:[]
  }
];
