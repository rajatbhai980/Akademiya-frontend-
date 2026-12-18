import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Gem, Star, Trophy } from 'lucide-react';
import { Card, Badge, Button, Loader, EmptyState } from '../../components/common';
import { profileApi } from '../../api';
import { useAuth } from '../../hooks/useAuth';
import { useNotification } from '../../hooks/useNotification';
import './Profile.css';

export default function Profile() {
  const { pk } = useParams();
  const { user } = useAuth();
  const { notifyError } = useNotification();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const profileId = pk || user?.id;

  useEffect(() => {
    if (!profileId) return;
    setIsLoading(true);
    profileApi
      .fetchProfile(profileId)
      .then(({ data }) => setProfile(data))
      .catch((err) => notifyError(err.message))
      .finally(() => setIsLoading(false));
  }, [profileId, notifyError]);

  if (isLoading) return <Loader fullPage label="Loading profile" />;

  if (!profile) {
    return (
      <EmptyState
        title="Profile not found"
        description="This scholar doesn't exist or has been removed."
        action={<Button onClick={() => navigate('/')}>Go home</Button>}
      />
    );
  }

  const { profile_info: info, performance_info: perf, follower_count, followee_count } = profile;

  return (
    <div className="fade-in ak-profile">
      <div className="ak-profile__identity">
        <img
          className="ak-profile__avatar"
          src={info.photo || 'https://placehold.co/192x192?text=%20'}
          alt={info.username}
        />
        <header className="ak-profile__header">
          <div className="ak-profile__name-row">
            <h1 className="ak-profile__name">{info.username}</h1>
            {info.is_staff && <Badge tone="admin">Administrator</Badge>}
          </div>
          <div className="ak-profile__social-stats" aria-label="Community counts">
            <div className="ak-profile__social-stat">
              <span>Followers</span>
              <strong>{follower_count}</strong>
            </div>
            <div className="ak-profile__social-stat">
              <span>Following</span>
              <strong>{followee_count}</strong>
            </div>
          </div>
          {info.bio && <p className="ak-profile__bio">{info.bio}</p>}
          <div className="ak-profile__badges">
            {info.semester && <Badge tone="primary">Semester {info.semester}</Badge>}
            {info.subscribed && <Badge tone="success">Subscribed</Badge>}
          </div>
        </header>
      </div>
      <Card className="ak-profile__card">
        <div className="ak-profile__details">
          <div className="ak-profile__detail-row">
            <span className="ak-profile__detail-label"><Gem size={17} /> Gems</span>
            <strong>{info.gems}</strong>
          </div>
          <div className="ak-profile__detail-row">
            <span className="ak-profile__detail-label"><Star size={17} /> Level</span>
            <strong>{perf.level} <span className="ak-profile__detail-secondary">({perf.experience} XP)</span></strong>
          </div>
          <div className="ak-profile__detail-row">
            <span className="ak-profile__detail-label"><Trophy size={17} /> Accuracy</span>
            <strong>
              {perf.correct_ratio?.toFixed ? perf.correct_ratio.toFixed(1) : perf.correct_ratio}%
              <span className="ak-profile__detail-secondary"> ({perf.correct}/{perf.attempted} correct)</span>
            </strong>
          </div>
        </div>

      </Card>
    </div>
  );
}
