import { Link } from 'react-router-dom';

type BrandProps = { className?: string };

export function Brand({ className = '' }: BrandProps) {
  return (
    <Link className={`wordmark brand-lockup ${className}`.trim()} to="/" aria-label="TRENDORA home">
      <svg className="brand-symbol" viewBox="0 0 36 36" aria-hidden="true">
        <path d="M18 2.5 21.7 12l9.8-3.7-3.7 9.8 9.7 3.9-9.7 3.8 3.7 9.8-9.8-3.7-3.7 9.6-3.8-9.6-9.8 3.7 3.7-9.8-9.6-3.8 9.6-3.9-3.7-9.8 9.8 3.7L18 2.5Z" transform="translate(0 -1.5) scale(.95)" fill="currentColor" opacity=".12" />
        <path d="M10 10h16M18 10v17m-7 0h14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="27" cy="9" r="2" fill="currentColor" />
      </svg>
      <span className="brand-name">TRENDORA</span><sup>®</sup>
    </Link>
  );
}
