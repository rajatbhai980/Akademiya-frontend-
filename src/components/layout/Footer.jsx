import './Footer.css';

export default function Footer() {
  return (
    <footer className="ak-footer">
      <div className="page-container ak-footer__inner">
        <span>© {new Date().getFullYear()} Akademiya</span>
        <span className="text-muted">Learning ≠ Suffering</span>
      </div>
    </footer>
  );
}
