export const researchPage = {
  heading:"Beyond What Exists. Into What's Possible.",
  intro:['At Dream2Makers, innovation begins with curiosity. We explore emerging technologies, investigate new technical approaches and experiment with ideas that have the potential to become meaningful products.', 'Our research initiatives give us the freedom to explore, prototype and push beyond conventional development approaches.'],
  processHeading:'Research. Experiment. Validate. Build.',
  process:['Identify an interesting problem or opportunity.','Research existing approaches and technologies.','Develop a small experimental prototype.','Test feasibility and evaluate results.','Decide whether to develop it into a product.'],
  collaborationHeading:'Have a Technical Challenge Worth Exploring?',
  collaboration:'We welcome opportunities to collaborate with institutions, researchers, developers and organisations interested in exploring innovative technical solutions.'
};
export const domains = [
  ['Computer Science & Code Visualization','Exploring ways to make programming concepts, execution flows and software systems more visual and interactive.','code'],
  ['Immersive Technology','Exploring VR, interactive environments and simulation-based experiences.','headset'],
  ['Interactive Systems','Investigating new approaches to interaction, visualization and user experiences.','layers'],
  ['Experimental Software Development','Building proof-of-concept systems, reusable tools and experimental development workflows.','flask']
];
// Add approved experiments, demonstrations, breakdowns, findings or articles here.
export const researchEntries = [{
  slug:'visualising-code-execution', title:'Making code execution visible', type:'Research direction', published:true,
  summary:'An open question from Dream2Makers Labs about how learners follow a program as it runs.',
  sections:[
    ['The question','A program is written as text, but its behaviour unfolds over time. How could a learner follow the order of execution, see changes in state and connect those changes back to the code?'],
    ['What we are exploring','The Code Visualization Initiative considers visual and interactive representations of programming concepts, execution flows and technical systems.'],
    ['Questions for exploration','Which details help explain a change in state? When does an animation clarify a sequence? Which parts of a program should a learner be able to step through at their own pace?']
  ], project:'code-visualization'
}];
