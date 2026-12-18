import { useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Globe, Layers } from 'lucide-react';
import './Home.css';

const MODES = [
  { id: 'select', label: 'Single subject', icon: BookOpen },
  { id: 'custom', label: 'Custom mix', icon: Layers },
  { id: 'all', label: 'Everything', icon: Globe },
];

export default function Home() {
  const navigate = useNavigate();

  return (
    <section className="ak-home" aria-label="Choose a game mode">
      <section className="ak-home__picker">
        <h1 className="ak-home__title">Pick a mode</h1>
        <div className="ak-home__modes">
          {MODES.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className="ak-home__mode"
              onClick={() => navigate(`/play/setup/${id}`)}
            >
              <span className="ak-home__mode-icon"><Icon size={21} /></span>
              <span>{label}</span>
              <ArrowRight className="ak-home__mode-arrow" size={19} />
            </button>
          ))}
        </div>
      </section>
    </section>
  );
}
