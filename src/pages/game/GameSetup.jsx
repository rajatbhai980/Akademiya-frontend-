import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Play, ChevronLeft } from 'lucide-react';
import { Card, Button, Loader } from '../../components/common';
import { gameApi } from '../../api';
import { useNotification } from '../../hooks/useNotification';
import './Game.css';

const MODES = [
  { id: 'select', label: 'Single subject' },
  { id: 'custom', label: 'Custom mix' },
  { id: 'all', label: 'Everything' },
];

export default function GameSetup() {
  const { notifyError } = useNotification();
  const navigate = useNavigate();
  const { mode } = useParams();

  const [order, setOrder] = useState('desc');
  const [semesters, setSemesters] = useState([]);
  const [semesterId, setSemesterId] = useState('');
  const [subjects, setSubjects] = useState([]);
  const [selectedSubjectIds, setSelectedSubjectIds] = useState([]);
  const [pageCounts, setPageCounts] = useState({});
  const [pagesPerSubject, setPagesPerSubject] = useState({});
  const [allPages, setAllPages] = useState(5);
  const [isLoadingSubjects, setIsLoadingSubjects] = useState(false);
  const [isStarting, setIsStarting] = useState(false);

  useEffect(() => {
    if (mode === 'all') return;
    gameApi
      .fetchSemesters()
      .then(({ data }) => setSemesters(data))
      .catch((err) => notifyError(err.message));
  }, [mode, notifyError]);

  useEffect(() => {
    if (!semesterId) {
      setSubjects([]);
      return;
    }
    setIsLoadingSubjects(true);
    gameApi
      .fetchSubjects(semesterId)
      .then(({ data }) => setSubjects(data))
      .catch((err) => notifyError(err.message))
      .finally(() => setIsLoadingSubjects(false));
  }, [semesterId, notifyError]);

  useEffect(() => {
    if (!subjects.length || mode === 'all') return;
    const subjectsPayload = subjects.map((s) => ({ subject_name: s.name, id: s.id }));
    gameApi
      .fetchPageCounts(subjectsPayload)
      .then(({ data }) => setPageCounts(data))
      .catch(() => {});
  }, [subjects, mode]);

  const toggleSubject = (id) => {
    setSelectedSubjectIds((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const handleStart = async () => {
    setIsStarting(true);
    try {
      let payload;
      if (mode === 'select') {
        const subject = subjects.find((s) => s.id === selectedSubjectIds[0]);
        if (!subject) throw new Error('Pick a subject to start.');
        payload = {
          mode: 'select',
          subject: { id: subject.id, pages: pagesPerSubject[subject.id] || 1 },
          order,
        };
      } else if (mode === 'custom') {
        if (!selectedSubjectIds.length) throw new Error('Pick at least one subject.');
        payload = {
          mode: 'custom',
          subjects: selectedSubjectIds.map((id) => ({ id, pages: pagesPerSubject[id] || 1 })),
          order,
        };
      } else {
        payload = { mode: 'all', pages: allPages, order };
      }

      const { data } = await gameApi.startGame(payload);
      navigate(`/play/session/${data.session_id}`);
    } catch (err) {
      notifyError(err.message || err.data?.detail || 'Could not start the game.');
    } finally {
      setIsStarting(false);
    }
  };

  if (!MODES.some((item) => item.id === mode)) return <Navigate to="/" replace />;

  const modeLabel = MODES.find((item) => item.id === mode)?.label;

  return (
    <div className="ak-game-setup fade-in">
      <div className="ak-game-setup__heading">
        <button
          type="button"
          className="ak-game-setup__back"
          onClick={() => navigate('/')}
          aria-label="Back to mode selection"
        >
          <ChevronLeft size={22} aria-hidden="true" />
        </button>
        <h1 className="ak-game-setup__title">{modeLabel}</h1>
        <span className="ak-game-setup__heading-spacer" aria-hidden="true" />
      </div>

      <Card className="ak-game-setup__options">
        {mode !== 'all' && (
          <>
            <div className="ak-game-setup__field-row">
              <label className="ak-field__label" htmlFor="semester">Semester</label>
              <select
                id="semester"
                className="ak-field__input"
                value={semesterId}
                onChange={(e) => {
                  setSemesterId(e.target.value);
                  setSelectedSubjectIds([]);
                }}
              >
                <option value="">Choose a semester</option>
                {semesters.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            {(isLoadingSubjects || subjects.length > 0) && (
              <div className="ak-game-setup__subjects">
                {isLoadingSubjects ? (
                  <Loader label="Loading subjects" />
                ) : subjects.map((subject) => {
                const checked = selectedSubjectIds.includes(subject.id);
                const maxPages = pageCounts[subject.name] || 10;
                return (
                  <div key={subject.id} className="ak-subject-row">
                    <input
                      type={mode === 'select' ? 'radio' : 'checkbox'}
                      name="subject"
                      checked={checked}
                      onChange={() =>
                        mode === 'select' ? setSelectedSubjectIds([subject.id]) : toggleSubject(subject.id)
                      }
                    />
                    <span className="ak-subject-row__name">{subject.name}</span>
                    {checked && (
                      <div className="ak-game-setup__subject-pages">
                        <label htmlFor={`pages-${subject.id}`}>Pages</label>
                        <input
                          id={`pages-${subject.id}`}
                          type="number"
                          min={1}
                          max={maxPages}
                          value={pagesPerSubject[subject.id] || 1}
                          onChange={(e) =>
                            setPagesPerSubject((prev) => ({ ...prev, [subject.id]: Number(e.target.value) }))
                          }
                          className="ak-field__input"
                        />
                      </div>
                    )}
                  </div>
                );
                })}
              </div>
            )}
          </>
        )}

        {mode === 'all' && (
          <div className="ak-game-setup__field-row">
            <label className="ak-field__label" htmlFor="all-pages">Pages</label>
            <input
              id="all-pages"
              type="number"
              min={1}
              className="ak-field__input"
              value={allPages}
              onChange={(e) => setAllPages(Number(e.target.value))}
            />
          </div>
        )}

        <div className="ak-game-setup__field-row">
          <label className="ak-field__label" htmlFor="question-order">Order</label>
          <select
            id="question-order"
            className="ak-field__input"
            value={order}
            onChange={(e) => setOrder(e.target.value)}
          >
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </select>
        </div>

        <Button
          className="ak-game-setup__start"
          size="lg"
          fullWidth
          icon={<Play size={20} />}
          isLoading={isStarting}
          onClick={handleStart}
        >
          Start
        </Button>
      </Card>
    </div>
  );
}
