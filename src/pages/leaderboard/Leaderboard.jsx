import { useEffect, useState } from 'react';
import { Trophy, Medal } from 'lucide-react';
import { Card, Loader, EmptyState, Badge } from '../../components/common';
import { leaderboardApi } from '../../api';
import { useNotification } from '../../hooks/useNotification';
import { useNavigate } from 'react-router-dom';
import './Leaderboard.css';

export default function Leaderboard() {
  const { notifyError } = useNotification();
  const [scholars, setScholars] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    leaderboardApi
      .fetchLeaderboard()
      .then(({ data }) => setScholars(data))
      .catch((err) => notifyError(err.message))
      .finally(() => setIsLoading(false));
  }, [notifyError]);

  if (isLoading) return <Loader fullPage label="Loading leaderboard" />;

  return (
    <div className="ak-leaderboard fade-in">
      <h1 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Trophy size={28} style={{ color: 'var(--color-primary)' }} /> Leaderboard
      </h1>

      {scholars.length === 0 ? (
        <EmptyState title="No rankings yet" description="Play a quiz to be the first on the board." />
      ) : (
        <Card>
          {scholars.map((s, i) => (
            <div
              key={`${s.username}-${i}`}
              className="ak-leaderboard__row"
              onClick={() => navigate(`/profile/${s.id}`)}
            >
              <span className="ak-leaderboard__rank">
                {i < 3 ? (
                  <Medal size={20} className={`ak-leaderboard__medal ak-leaderboard__medal--${i}`} />
                ) : (
                  i + 1
                )}
              </span>

              {s.photo ? (
                <img className="ak-leaderboard__avatar" src={s.photo} alt={s.username} />
              ) : (
                <div className="ak-leaderboard__avatar ak-leaderboard__avatar--fallback">
                  {s.username.charAt(0).toUpperCase()}
                </div>
              )}

              <div className="ak-leaderboard__identity">
                <span className="ak-leaderboard__name">{s.username}</span>
              </div>
              <div className="ak-leaderboard__ranking">
                {s.is_staff && <Badge tone="admin">Administrator</Badge>}
                <span className="ak-leaderboard__level">Level {s.level}</span>
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
