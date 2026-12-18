import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Check, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Button, Card } from '../../components/common';
import './Game.css';

export default function GameAnswerReview() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const results = state?.results;
  const questions = results?.reviewQuestions ?? [];
  const questionIndex = Number.isInteger(state?.questionIndex) ? state.questionIndex : 0;

  if (!results) return <Navigate to="/" replace />;
  if (!questions.length) return <Navigate to="/play/results" replace state={results} />;

  const currentIndex = Math.min(Math.max(questionIndex, 0), questions.length - 1);
  const question = questions[currentIndex];
  const goToQuestion = (index) =>
    navigate('/play/results/answers', { state: { results, questionIndex: index }, replace: true });
  const exitReview = () => navigate(-1);

  return (
    <main className="ak-answer-review fade-in">
      <div className="ak-answer-review__header">
        <Button variant="ghost" icon={<X size={18} />} onClick={exitReview}>
          Exit answers
        </Button>
        <span className="ak-answer-review__count" aria-live="polite">
          Question {currentIndex + 1} of {questions.length}
        </span>
      </div>

      <div
        className="ak-answer-review__progress"
        role="progressbar"
        aria-label="Answer review progress"
        aria-valuemin={1}
        aria-valuemax={questions.length}
        aria-valuenow={currentIndex + 1}
      >
        <div
          className="ak-answer-review__progress-fill"
          style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
        />
      </div>

      <h1 className="ak-answer-review__title">Correct answer</h1>
      <Card className="ak-results__review-question">
        <p className="ak-question__text">
          <span className="ak-results__review-number">Question {currentIndex + 1}</span>
          {question.description}
        </p>
        <div className="ak-results__review-answers">
          {(question.answers ?? []).map((answer, answerIndex) => (
            <div
              key={answer.id ?? answerIndex}
              className={`ak-results__review-answer ${answer.correct ? 'ak-results__review-answer--correct' : ''}`}
            >
              <span>{answer.description}</span>
              {answer.correct && (
                <span className="ak-results__review-correct-label">
                  <Check size={16} aria-hidden="true" /> Correct answer
                </span>
              )}
            </div>
          ))}
        </div>
      </Card>

      <nav className="ak-answer-review__controls" aria-label="Answer review pagination">
        <Button
          variant="secondary"
          icon={<ChevronLeft size={18} />}
          disabled={currentIndex === 0}
          onClick={() => goToQuestion(currentIndex - 1)}
        >
          Previous
        </Button>
        <Button
          icon={<ChevronRight size={18} />}
          disabled={currentIndex === questions.length - 1}
          onClick={() => goToQuestion(currentIndex + 1)}
        >
          Next
        </Button>
      </nav>
    </main>
  );
}
