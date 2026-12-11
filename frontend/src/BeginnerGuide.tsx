import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Network, FlaskConical, MessageCircle } from 'lucide-react';

const features = [
  { name: 'Knowledge Graph', path: '/graphs/sample', icon: Network, text: 'Make a visual map of a subject. Each concept holds notes, and connections show how ideas relate.' },
  { name: 'Research Studio', path: '/research', icon: BookOpen, text: 'Find publication titles, authors, dates, and DOI links. Save useful sources and inspect the original papers.' },
  { name: 'AI Tutor', path: '/tutor', icon: MessageCircle, text: 'Ask a question, request a simpler explanation, or work through an example at your starting level.' },
  { name: 'Interactive Labs', path: '/labs', icon: FlaskConical, text: 'Change inputs and watch what happens in gradient descent, linear regression, and Bayesian updating.' },
];

export default function BeginnerGuide() {
  return <div className="beginner-guide" id="beginner-guide">
    <section className="beginner-purpose" aria-labelledby="beginner-title">
      <div>
        <span className="beginner-eyebrow">New to Nexora?</span>
        <h2 id="beginner-title">Turn a question into something you understand.</h2>
        <p>Nexora is a study workspace. Find sources, connect ideas, ask for explanations, and practice what you learn. Keep useful material together so your next study session has a starting point.</p>
      </div>
      <aside className="beginner-audience">
        <h3>Who is it for?</h3>
        <p>Students preparing for exams, independent learners exploring technical subjects, and project builders making sense of unfamiliar research.</p>
        <p>You can begin with a single question. The sample graph and built-in labs help you explore statistics and machine learning.</p>
      </aside>
    </section>

    <section className="beginner-problem" aria-labelledby="beginner-problem-title">
      <h2 id="beginner-problem-title">Pick up where you left off.</h2>
      <p>A paper in one tab, an explanation in a chat, and notes somewhere else can make studying hard to resume. Nexora connects those activities around the same topic.</p>
      <div className="beginner-benefits">
        <div><h3>See the relationships</h3><p>A concept map helps you discover prerequisites and connect a new idea to something you already know.</p></div>
        <div><h3>Follow the source</h3><p>Publication results include DOI links you can follow to check the original work behind your research.</p></div>
        <div><h3>Move into practice</h3><p>Continue from an explanation into a lab, quiz, or flashcard. Your saved material is available in the Vault.</p></div>
      </div>
    </section>

    <section aria-labelledby="beginner-features-title">
      <div className="beginner-section-heading"><h2 id="beginner-features-title">Choose what you need right now.</h2><p>Start with the tool that fits your question.</p></div>
      <div className="beginner-features">{features.map(({ name, path, icon: Icon, text }) =>
        <Link className="beginner-feature" to={path} key={path}>
          <Icon size={24} aria-hidden="true"/>
          <h3>{name}</h3><p>{text}</p>
          <span>Explore <ArrowRight size={16} aria-hidden="true"/></span>
        </Link>
      )}</div>
      <div className="beginner-more">
        <h3>Build on your progress</h3>
        <p><Link to="/debate">Socratic Debate</Link> helps you practice an argument. <Link to="/learn">Roadmaps and quizzes</Link> help you plan and check your learning. <Link to="/flashcards">Flashcards</Link> schedule recall practice, while the <Link to="/vault">Knowledge Vault</Link> brings saved sources, sessions, and activity together.</p>
      </div>
    </section>

    <section className="beginner-start" aria-labelledby="beginner-start-title">
      <div><span className="beginner-eyebrow">Your first study session</span><h2 id="beginner-start-title">Try it with linear regression.</h2><p>Follow one topic through the workspace to see how the tools fit together.</p><Link className="primary" to="/graphs/sample">Start with the sample graph <ArrowRight size={17}/></Link></div>
      <ol>
        <li><strong>Explore a connection.</strong> Open the sample graph and select Linear regression. Read its notes and look at the connected concepts.</li>
        <li><strong>Ask one question.</strong> Try “Why do residuals matter?” in the Tutor, then explore the Linear Regression lab.</li>
        <li><strong>Keep something to review.</strong> Create a flashcard or save a useful source to your Vault.</li>
      </ol>
    </section>

    <section className="beginner-faq" aria-labelledby="beginner-faq-title">
      <h2 id="beginner-faq-title">Before you get started</h2>
      <details><summary>Do I need an account?</summary><p>You can explore the sample workspace as a guest. Sample graph edits reset when reopened. <Link to="/register">Create an account</Link> to save private graphs and use account-based storage.</p></details>
      <details><summary>How is this different from using separate study tools?</summary><p>Nexora combines visual concept mapping, publication discovery, AI explanations, and practice in one workspace. A topic can lead you from a graph into research, then into material you save for review.</p></details>
      <details><summary>How should I use the AI answers?</summary><p>Ask for examples and follow-up explanations, then test your understanding. Check important claims against original sources. Research Studio searches publication metadata, and a generated synthesis is a starting point for reading.</p></details>
      <details><summary>Where can I find help or change the appearance?</summary><p>Use How to Use on a feature page for guidance. The <Link to="/help">Help Center</Link> collects tutorials, and <Link to="/settings">Settings</Link> lets you adjust motion and walkthrough preferences. The theme button switches between light and dark appearance.</p></details>
    </section>
  </div>;
}
