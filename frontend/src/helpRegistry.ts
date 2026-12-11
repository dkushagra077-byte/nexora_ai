import { guides, type Guide } from './guides';

export type Practice = {
  instruction: string;
  label: string;
  choices: [string, string, string];
  response: string;
};

export const toolGuides = {
  concepts: {
    title: 'Create and find concepts',
    description: 'Break a topic into ideas you can name and revisit.',
    steps: [
      ['Add a concept', 'Choose Concept and give your new idea a short, descriptive name.'],
      ['Add notes', 'Select a concept and use Notes to describe it in your own words.'],
      ['Find it again', 'Use Find a concept to filter the list by name.'],
    ],
    example: 'Add Gradient descent and note how it adjusts model parameters.',
    recovery: 'If the list appears empty, clear your search or use Fit View on the canvas.',
  },
  connections: {
    title: 'Connect concepts',
    description: 'Link two ideas to show that they belong together.',
    steps: [
      ['Choose a starting idea', 'Select a concept on the canvas or from the list.'],
      ['Choose a destination', 'Pick a different idea from Connect to and choose Add connection. You can also drag from one node handle to another.'],
      ['Check the result', 'Follow the new line on the canvas. Select the connection’s removal control if you linked the wrong ideas.'],
    ],
    example: 'Connect Linear regression to Statistics to show a useful prerequisite.',
    recovery: 'Choose two different concepts. An existing connection is excluded from the destination list.',
  },
  history: {
    title: 'Review graph versions',
    description: 'Return to an earlier version of a private graph without changing its saved revision immediately.',
    steps: [
      ['Open Versions', 'Use Versions in the graph toolbar after signing in and opening a private graph.'],
      ['Choose a revision', 'Pick an earlier timestamp to load that revision into your draft. Export unfinished work first if you need to keep it.'],
      ['Save when ready', 'Review the draft and choose Save to record it as a new revision.'],
    ],
    example: 'Recover a concept from the version you saved before removing it.',
    recovery: 'If another edit saved a newer revision, export your draft and reopen the graph.',
  },
  export: {
    title: 'Save or export a graph',
    description: 'Save a private graph to your workspace or download a copy of the current draft.',
    steps: [
      ['Review the draft', 'Check that you have named your concepts and that their links make sense.'],
      ['Save a private graph', 'Choose Save when editing a graph you own.'],
      ['Download a copy', 'Choose Export to download the draft as a JSON file. The sample supports export without signing in.'],
    ],
    example: 'Export your draft before leaving the sample graph.',
    recovery: 'If the file does not appear, check your browser’s downloads.',
  },
  sources: {
    title: 'Read publication results',
    description: 'Use the returned titles, authors, dates and DOI links to decide which sources to read.',
    steps: [
      ['Scan the results', 'Look for relevant titles and check the publication year.'],
      ['Open a DOI link', 'Select a title to go to its publisher.'],
      ['Check the claim', 'Read the source and verify what it supports before citing it.'],
    ],
    example: 'Compare the date and topic of two papers before opening their publisher pages.',
    recovery: 'If you find no matches, remove the year filters or search with fewer terms.',
  },
  preferences: {
    title: 'Adjust your interface',
    description: 'Choose how much detail and movement you want on this device.',
    steps: [
      ['Choose a layout', 'Simple mode puts essential actions first. Advanced mode opens optional graph and research controls.'],
      ['Choose your guidance', 'Use the walkthrough and demonstration switches to control which learning tools appear in guides.'],
      ['Make text easier to read', 'Use larger text or reduce motion. Your choices are saved in this browser.'],
    ],
    example: 'Turn on larger text and reduce motion on a smaller screen.',
    recovery: 'When you want to revisit a completed walkthrough, clear tutorial progress in Settings.',
  },
} satisfies Record<string, Guide>;

const registry = { ...guides, ...toolGuides };
type GuideId = keyof typeof registry;
export const tutorialVersion = 1;

export function getGuideId(guide: Guide) {
  return (Object.keys(registry) as GuideId[]).find(id => registry[id] === guide);
}

export const tutorialTargets: Partial<Record<GuideId, string[]>> = {
  overview: ['overview-concept', 'overview-research', 'workspace-theme'],
  graphs: ['graph-sample', 'graph-create', 'graph-sample'],
  editor: ['concept-create', 'graph-canvas', 'graph-tools', 'graph-tools'],
  concepts: ['concept-create', 'graph-canvas', 'concept-find'],
  connections: ['graph-canvas', 'concept-connect', 'graph-canvas'],
  history: ['graph-versions', 'graph-versions', 'graph-tools'],
  export: ['graph-canvas', 'graph-tools', 'graph-export'],
  research: ['research-topic', 'research-submit', 'research-results'],
  sources: ['research-results', 'research-results', 'research-results'],
  preferences: ['interface-preferences', 'interface-preferences', 'interface-preferences'],
};

export const demoPractices: Partial<Record<GuideId, Practice>> = {
  research: { instruction: 'You want recent papers about linear regression. Try a focused search.', label: 'Choose your search terms', choices: ['Science', 'Linear regression', 'Read everything'], response: 'A focused search gives you more relevant publications. Add a start year when you need newer work.' },
  sources: { instruction: 'You have found a promising paper. Practice following its source.', label: 'Choose your next action', choices: ['Cite the title immediately', 'Open the DOI link', 'Treat the result list as full text'], response: 'The DOI points to the publication. Read the source before deciding what evidence it supports.' },
  editor: { instruction: 'Your sample map contains Statistics and Linear regression. Try linking them.', label: 'Choose the relationship to add', choices: ['Statistics → Statistics', 'Statistics → Linear regression', 'Remove both concepts'], response: 'The sample connection is ready. Statistics helps explain how to assess a regression model.' },
  concepts: { instruction: 'Give a new idea a name you will recognize later.', label: 'Choose a name', choices: ['Stuff', 'Gradient descent', 'Untitled idea'], response: 'A specific name makes the concept easier to find and connect.' },
  connections: { instruction: 'Select a useful destination for the sample concept Statistics.', label: 'Connect to', choices: ['Statistics', 'Linear regression', 'No destination'], response: 'The sample now links Statistics to Linear regression.' },
  export: { instruction: 'You edited the sample graph and want to keep a copy.', label: 'Choose an action', choices: ['Close the tab', 'Export', 'Open fullscreen'], response: 'Export downloads the draft as a file you can keep.' },
};

