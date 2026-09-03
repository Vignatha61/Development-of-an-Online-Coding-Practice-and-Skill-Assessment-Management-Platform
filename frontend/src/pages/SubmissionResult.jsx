import { useNavigate, useParams } from "react-router-dom";

import Navbar from "../components/Navbar";
import SubmissionResultPanel from "../components/SubmissionResultPanel";

export default function SubmissionResult() {
  const navigate = useNavigate();
  const { submissionId } = useParams();

  return (
    <div className="app-shell">
      <Navbar />

      <main className="main-content">
        <div className="content-container">

          <div className="page-heading">
            <div>
              <button
                type="button"
                className="back-button"
                onClick={() => navigate("/submissions")}
              >
                ← Back to Submissions
              </button>

              <span className="eyebrow">
                EVALUATION
              </span>

              <h1>Submission Result</h1>

              <p>
                Review the evaluation status and
                test-case results for your submission.
              </p>
            </div>
          </div>

          <div className="panel-card">
            <SubmissionResultPanel
              submissionId={submissionId}
              onComplete={() => {}}
            />
          </div>

        </div>
      </main>
    </div>
  );
}