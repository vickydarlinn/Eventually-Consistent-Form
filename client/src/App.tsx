import { useSubmissions } from './hooks/useSubmissions';
import { SubmissionForm } from './components/SubmissionForm';
import { SubmissionList } from './components/SubmissionList';
import './App.css';

function App() {
  const { submissions, pending, isSubmitting, submit, dismissFailed, retryFailed } =
    useSubmissions();

  return (
    <div className="app">
      <header className="app-header">
        <h1>Eventually Consistent Form</h1>
        <p className="subtitle">
          Submissions are retried automatically on failure
        </p>
      </header>

      <main className="app-main">
        <section className="form-section">
          <h2>New Submission</h2>
          <SubmissionForm onSubmit={submit} disabled={isSubmitting} />
        </section>

        <section className="list-section">
          <h2>Submissions</h2>
          <SubmissionList
            submissions={submissions}
            pending={pending}
            onDismiss={dismissFailed}
            onRetry={retryFailed}
          />
        </section>
      </main>
    </div>
  );
}

export default App;
