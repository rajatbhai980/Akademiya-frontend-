import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Play, ChevronLeft } from 'lucide-react';
import { Card, Button, Loader } from '../../components/common';
import { gameApi, profileApi } from '../../api';
import { useAuth } from '../../hooks/useAuth';
import { useNotification } from '../../hooks/useNotification';
import './Game.css';

const MODES = [
  { id: 'select', label: 'Single subject' },
  { id: 'custom', label: 'Custom mix' },
  { id: 'all', label: 'Everything' },
];

export default function GameSetup() {
  const { notifyError } = useNotification();
  const { user } = useAuth();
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
  const [maxAllPages, setMaxAllPages] = useState(0);
  const [minAllPages, setMinAllPages] = useState(0);
  const [isLoadingAllPages, setIsLoadingAllPages] = useState(false);
  const [isLoadingPageCounts, setIsLoadingPageCounts] = useState(false);
  const [isLoadingSubjects, setIsLoadingSubjects] = useState(false);
  const [isStarting, setIsStarting] = useState(false);

  useEffect(() => {
    if (mode === 'all') return;
    let isCurrent = true;

    const loadSemesters = async () => {
      try {
        const [semesterResponse, profileResponse] = await Promise.all([
          gameApi.fetchSemesters(),
          user?.id ? profileApi.fetchProfile(user.id).catch(() => null) : Promise.resolve(null),
        ]);
        if (!isCurrent) return;

        const availableSemesters = semesterResponse.data;
        setSemesters(availableSemesters);

        const preferredSemester = profileResponse?.data?.profile_info?.semester ?? user?.semester;
        if (preferredSemester == null) return;

        const preferredNumber = String(preferredSemester);
        const matchingSemester = availableSemesters.find((semester) => {
          const match = String(semester.name).match(/^\s*(?:semester\s*)?(\d+)\s*$/i);
          return match?.[1] === preferredNumber;
        });

        if (matchingSemester) setSemesterId(String(matchingSemester.id));
      } catch (err) {
        if (isCurrent) notifyError(err.message);
      }
    };

    loadSemesters();
    return () => {
      isCurrent = false;
    };
  }, [mode, notifyError, user?.id, user?.semester]);

  useEffect(() => {
    if (mode !== 'all') return;
    let isCurrent = true;
    setIsLoadingAllPages(true);

    const loadAllPageCount = async () => {
      try {
        const { data: availableSemesters } = await gameApi.fetchSemesters();
        const subjectResponses = await Promise.all(
          availableSemesters.map((semester) => gameApi.fetchSubjects(semester.id))
        );
        const allSubjects = subjectResponses.flatMap(({ data }) => data);
        if (!allSubjects.length) {
          if (isCurrent) {
            setMaxAllPages(0);
            setMinAllPages(0);
          }
          return;
        }

        const { data: counts } = await gameApi.fetchPageCounts(
          allSubjects.map((subject) => ({ subject_name: subject.name, id: subject.id }))
        );
        if (!isCurrent) return;

        const totalAvailablePages = allSubjects.reduce(
          (total, subject) => total + Number(counts[subject.name] || 0),
          0
        );
        const minimumPages = allSubjects.length;
        setMaxAllPages(totalAvailablePages);
        setMinAllPages(minimumPages);
        setAllPages((current) => Math.min(Math.max(current, minimumPages), totalAvailablePages || 1));
      } catch (err) {
        if (isCurrent) notifyError(err.message);
      } finally {
        if (isCurrent) setIsLoadingAllPages(false);
      }
    };

    loadAllPageCount();
    return () => {
      isCurrent = false;
    };
  }, [mode, notifyError]);

  useEffect(() => {
    if (!semesterId) {
      setSubjects([]);
      return;
    }
    let isCurrent = true;
    setIsLoadingSubjects(true);
    setSubjects([]);
    setPageCounts({});
    gameApi
      .fetchSubjects(semesterId)
      .then(({ data }) => {
        if (isCurrent) setSubjects(data);
      })
      .catch((err) => {
        if (isCurrent) notifyError(err.message);
      })
      .finally(() => {
        if (isCurrent) setIsLoadingSubjects(false);
      });
    return () => {
      isCurrent = false;
    };
  }, [semesterId, notifyError]);

  useEffect(() => {
    if (!subjects.length || mode === 'all') {
      setPageCounts({});
      setIsLoadingPageCounts(false);
      return;
    }
    let isCurrent = true;
    setIsLoadingPageCounts(true);
    const subjectsPayload = subjects.map((s) => ({ subject_name: s.name, id: s.id }));
    gameApi
      .fetchPageCounts(subjectsPayload)
      .then(({ data }) => {
        if (!isCurrent) return;
        setPageCounts(data);
        setSelectedSubjectIds((selected) =>
          selected.filter((id) => {
            const subject = subjects.find((item) => item.id === id);
            return subject && Number(data[subject.name]) > 0;
          })
        );
      })
      .catch(() => {})
      .finally(() => {
        if (isCurrent) setIsLoadingPageCounts(false);
      });
    return () => {
      isCurrent = false;
    };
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
        const maxPages = Math.max(1, Number(pageCounts[subject.name] ?? 1));
        payload = {
          mode: 'select',
          subject: {
            id: subject.id,
            pages: Math.min(pagesPerSubject[subject.id] ?? maxPages, maxPages),
          },
          order,
        };
      } else if (mode === 'custom') {
        if (!selectedSubjectIds.length) throw new Error('Pick at least one subject.');
        payload = {
          mode: 'custom',
          subjects: selectedSubjectIds.map((id) => {
            const subject = subjects.find((s) => s.id === id);
            const maxPages = Math.max(1, Number(pageCounts[subject?.name] ?? 1));
            return {
              id,
              pages: Math.min(pagesPerSubject[id] ?? maxPages, maxPages),
            };
          }),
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
                  setSubjects([]);
                  setSelectedSubjectIds([]);
                  setPageCounts({});
                  setPagesPerSubject({});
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
                const maxPages = Math.max(0, Number(pageCounts[subject.name] ?? 1));
                return (
                  <div key={subject.id} className="ak-subject-row">
                    <input
                      type={mode === 'select' ? 'radio' : 'checkbox'}
                      name="subject"
                      checked={checked}
                      disabled={isLoadingPageCounts || maxPages === 0}
                      onChange={() =>
                        mode === 'select' ? setSelectedSubjectIds([subject.id]) : toggleSubject(subject.id)
                      }
                    />
                    <span className="ak-subject-row__name">{subject.name}</span>
                    {checked && maxPages > 0 && (
                      <div className="ak-game-setup__subject-pages">
                        <label htmlFor={`pages-${subject.id}`}>Pages</label>
                        <select
                          id={`pages-${subject.id}`}
                          className="ak-field__input"
                          value={Math.min(pagesPerSubject[subject.id] ?? maxPages, maxPages)}
                          disabled={isLoadingPageCounts}
                          onChange={(e) =>
                            setPagesPerSubject((prev) => ({ ...prev, [subject.id]: Number(e.target.value) }))
                          }
                        >
                          {Array.from({ length: maxPages }, (_, index) => index + 1).map((pageCount) => (
                            <option key={pageCount} value={pageCount}>{pageCount}</option>
                          ))}
                        </select>
                      </div>
                    )}
                    {checked && maxPages === 0 && <span className="text-muted">No pages available</span>}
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
            <select
              id="all-pages"
              className="ak-field__input"
              value={Math.min(allPages, maxAllPages || 1)}
              disabled={isLoadingAllPages || maxAllPages < minAllPages}
              onChange={(e) => setAllPages(Number(e.target.value))}
            >
              {Array.from({ length: maxAllPages }, (_, index) => index + 1).map((pageCount) => (
                <option key={pageCount} value={pageCount} disabled={pageCount < minAllPages}>
                  {pageCount}
                </option>
              ))}
            </select>
            {minAllPages > 1 && maxAllPages >= minAllPages && (
              <span className="ak-game-setup__field-hint">
                Select at least {minAllPages} pages to include every subject.
              </span>
            )}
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
          disabled={mode === 'all' && (isLoadingAllPages || maxAllPages < minAllPages)}
          onClick={handleStart}
        >
          Start
        </Button>
      </Card>
    </div>
  );
}
