export type Guide = {
  title: string;
  description: string;
  steps: [string, string][];
  example: string;
  recovery: string;
};

export const guides = {
  flashcards: {
    title: 'Review with flashcards',
    description: 'Create question-and-answer cards and review them when they’re due.',
    steps: [
      ['Add a flashcard', 'Enter a question and an answer, then choose Add flashcard.'],
      ['Recall the answer', 'Try to answer before choosing Show answer.'],
      ['Schedule the next review', 'Choose Remembered to review later, or review again in ten minutes.'],
    ],
    example: 'Ask what a DOI identifies. Reveal the answer after trying to recall it.',
    recovery: 'Open Manage flashcards to check when each card is next due.',
  },
  landing: {
    title: 'Get started with Nexora',
    description: 'Explore a workspace for mapping ideas and discovering research.',
    steps: [
      ['Open the workspace', 'Start with the sample dashboard. You can explore it without an account.'],
      ['Explore the graph', 'Pick a machine-learning concept to see what it means and how it relates to other ideas.'],
      ['Create an account', 'Set a learning goal and save private graphs when account access is configured.'],
    ],
    example: 'Start with Statistics, then look up publications related to that concept.',
    recovery: 'If account access is unavailable, choose Open workspace to try the sample.',
  },
  overview: {
    title: 'Explore your workspace',
    description: 'Use the overview as a starting point for your graph and research.',
    steps: [
      ['Select a concept', 'Click a node or choose it from the Concept dropdown to read its explanation.'],
      ['Follow a connection', 'Open the graph workspace to edit the map or select Find related publications to search for sources.'],
      ['Personalize your workspace', 'Sign in and use Settings to set your learning goal and starting level. The sun or moon button changes the theme.'],
    ],
    example: 'Select Linear regression, then open Research Studio with that topic already filled in.',
    recovery: 'Use Fit View on the graph preview if you pan away from the nodes.',
  },
  graphs: {
    title: 'Find or create a graph',
    description: 'Open the sample to practice or create a private graph for your own topic.',
    steps: [
      ['Try the sample', 'Open Machine learning foundations to experiment with concepts and connections.'],
      ['Create a private graph', 'Sign in, enter a graph name, and choose Create graph.'],
      ['Continue editing', 'Open a graph by name to pick up from its last saved revision.'],
    ],
    example: 'Create a graph named Exam revision and give each subject its own concept.',
    recovery: 'Export your draft if you want to keep sample edits after leaving the graph.',
  },
  editor: {
    title: 'Build your knowledge graph',
    description: 'Map relationships between ideas, capture notes, and review earlier revisions.',
    steps: [
      ['Add and find concepts', 'Choose Concept to add a node. Select it on the canvas or use Find a concept, then edit its name and notes.'],
      ['Connect and arrange ideas', 'Drag nodes into place. Connect their handles, or choose a destination under Connect to and select Add connection. Use the minimap or fullscreen control for larger maps.'],
      ['Revise your graph', 'Use the removal buttons to delete a concept or connection from the draft. For private graphs, Versions opens an earlier draft you can save as a new revision.'],
      ['Keep your work', 'Use Save in a private graph or Export to download the draft as JSON. Sample edits reset when the graph is reopened.'],
    ],
    example: 'Add Gradient descent and connect it to Linear regression.',
    recovery: 'If a newer revision blocks your save, export your draft before reopening the graph.',
  },
  research: {
    title: 'Find research publications',
    description: 'Retrieve titles, authors, dates, and DOI links from the Crossref catalog.',
    steps: [
      ['Enter a focused topic', 'Type a research question or a few terms, or follow Find related publications from a concept on the overview.'],
      ['Narrow the search', 'Use either year field to limit publication dates. Choose Find publications or Cancel to stop a pending search.'],
      ['Review the sources', 'Open a title to follow its DOI to the publisher. Read the source before using it as evidence.'],
    ],
    example: 'Search for linear regression and enter 2020 in From year.',
    recovery: 'If results are sparse, clear the year limits or try broader terms.',
  },
  login: {
    title: 'Sign in to your account',
    description: 'Sign in to access your learning profile and saved graphs.',
    steps: [
      ['Choose a sign-in method', 'Use your email and password or choose Continue with Google when enabled.'],
      ['Open your workspace', 'Once signed in, open Knowledge Graph or return to your overview.'],
    ],
    example: 'Sign in with the email you verified during registration.',
    recovery: 'Choose Forgot password? if you cannot remember it.',
  },
  register: {
    title: 'Create your Nexora account',
    description: 'Use your account to save a private learning profile and graph collection.',
    steps: [
      ['Choose how to register', 'Enter your email and a password of at least eight characters, or continue with Google when enabled.'],
      ['Confirm your email', 'Open the confirmation link when prompted. Return to Nexora to sign in and set up your profile.'],
    ],
    example: 'After verification, add your first learning goal.',
    recovery: 'If the email is missing, check your spam folder and confirm the address was entered correctly.',
  },
  reset: {
    title: 'Request a password reset',
    description: 'Send a recovery link to the address associated with your account.',
    steps: [
      ['Enter your account email', 'Submit the email address you used to register.'],
      ['Open the recovery link', 'Check your inbox and open the link in the same browser.'],
    ],
    example: 'If your school address is the one you signed up with, enter that address.',
    recovery: 'Check spam or request a new link if the first one has expired.',
  },
  update: {
    title: 'Set a new password',
    description: 'Finish recovering your account using the link in your reset email.',
    steps: [
      ['Open the link from your email', 'Use the browser where you requested the reset.'],
      ['Choose a new password', 'Enter at least eight characters and submit the form.'],
    ],
    example: 'Use your new password the next time you sign in.',
    recovery: 'If you no longer have an active reset link, request a fresh one.',
  },
  settings: {
    title: 'Edit your learning profile',
    description: 'Update the profile details shown in your private workspace.',
    steps: [
      ['Enter your display name', 'Choose the name you want to see on the dashboard.'],
      ['Set your goal and level', 'Describe what you want to learn and choose the level that best matches your experience.'],
      ['Save your profile', 'Choose Save profile to apply your changes.'],
    ],
    example: 'Set “Learn machine learning from scratch” as your goal and select Beginner.',
    recovery: 'Sign in before editing. If your profile fails to load, use Retry.',
  },
  onboarding: {
    title: 'Set up your workspace',
    description: 'Give your workspace a name, a goal, and a starting level.',
    steps: [
      ['Enter your display name', 'Choose what you want the dashboard to call you.'],
      ['Write a goal', 'Pick one concrete thing you want to learn and choose your starting level.'],
      ['Save and continue', 'Choose Save profile to return to the overview. You can edit these details in Settings.'],
    ],
    example: 'Try “Understand the basics of statistics” at the Beginner level.',
    recovery: 'If saving fails, check your connection and try again.',
  },
  help: {
    title: 'Find the right guide',
    description: 'Browse instructions for the tools available in Nexora.',
    steps: [
      ['Search by feature or action', 'Use terms like research, connection, or password to find related guides.'],
      ['Open a matching guide', 'Select a guide to step through the instructions. Use the next and back buttons at your own pace.'],
    ],
    example: 'Search for export to find the guides that explain how to download a graph.',
    recovery: 'Clear the search field to see every guide.',
  },
  missing: {
    title: 'Get back to your workspace',
    description: 'Open an available workspace page from the navigation.',
    steps: [
      ['Return to overview', 'Use the link on this page to get back to the workspace.'],
      ['Reopen your feature', 'Use the sidebar to return to your graph, research, or settings.'],
    ],
    example: 'Open Knowledge Graph and choose a saved graph by name.',
    recovery: 'If you followed an old bookmark, choose the correct feature from the workspace sidebar.',
  },
  tutor: {
    title: 'Learn with AI Tutor',
    description: 'Ask questions tailored to your starting level and turn answers into flashcards.',
    steps: [
      ['Set concept and depth', 'Optionally enter a concept and choose Beginner, Intermediate, or Advanced depth.'],
      ['Ask a focused question', 'Submit your question to receive an explanation, example, pitfall, and check-yourself prompt.'],
      ['Save what matters', 'Add the suggested flashcard or save the tutor turn to your Knowledge Vault.'],
    ],
    example: 'Open Gradient descent from the graph and choose Ask Tutor to compare beginner vs. advanced explanations.',
    recovery: 'If a response feels too dense, switch Explanation depth to Beginner and ask a follow-up.',
  },
  debate: {
    title: 'Practice Socratic Debate',
    description: 'Defend or challenge claims against Socratic counter-questions and argument scoring.',
    steps: [
      ['Pick a claim and stance', 'Choose a preset claim or type your own thesis, then pick For or Against.'],
      ['Submit your reasoning', 'Include evidence or boundary conditions to strengthen your score across clarity, evidence, and reasoning.'],
      ['Refine and archive', 'Answer the Socratic question in your next turn and save the transcript to your Vault.'],
    ],
    example: 'Defend why linear models should be tried before deep networks, then address a counter-example.',
    recovery: 'If your Evidence score is low, cite a concrete mechanism, dataset check, or falsifiable condition.',
  },
  labs: {
    title: 'Experiment in Interactive Labs',
    description: 'Test optimization, linear regression, and Bayesian updating interactively.',
    steps: [
      ['Select a lab tab', 'Switch between Gradient Descent, Linear Regression, and Bayesian Updating.'],
      ['Manipulate parameters', 'Move sliders or click the scatter plot to watch loss, residuals, or posterior beliefs update live.'],
      ['Log your mastery', 'Choose Record mastery once you can predict how parameter changes shift the outcome.'],
    ],
    example: 'Increase the Gradient Descent learning rate past 1.0 to observe overshooting vs. steady convergence.',
    recovery: 'Use Reset or Reset points anytime to return a lab to its clean starting state.',
  },
  learn: {
    title: 'Follow an Adaptive Roadmap & Quiz',
    description: 'Generate a 4-stage study plan for your goal and check your mastery with quizzes.',
    steps: [
      ['Generate a roadmap', 'Enter your goal, level, and focus concepts to build a staged checklist.'],
      ['Track completed actions', 'Check off milestones as you map concepts, run labs, and synthesize sources.'],
      ['Take a concept quiz', 'Start a quiz on any topic, submit your answers, and log your score to the Vault.'],
    ],
    example: 'Generate a beginner roadmap for statistical machine learning, then complete the Linear regression quiz.',
    recovery: 'Re-run a quiz after reviewing flashcards or asking the AI Tutor about missed explanations.',
  },
  vault: {
    title: 'Manage Knowledge Vault & Analytics',
    description: 'Review saved papers, study sessions, mastery progress, and export your archive.',
    steps: [
      ['Review learning metrics', 'Check saved papers, logged sessions, average mastery, and assessment scores at a glance.'],
      ['Filter and update mastery', 'Search across your saved papers and sessions or record updated concept mastery.'],
      ['Export your archive', 'Use Export archive to download a JSON backup of your learning records.'],
    ],
    example: 'Save two papers in Research Studio and a debate transcript, then filter the Vault by topic.',
    recovery: 'When signed out, Vault records are stored locally in this browser; sign in to sync across devices.',
  },
} satisfies Record<string, Guide>;
