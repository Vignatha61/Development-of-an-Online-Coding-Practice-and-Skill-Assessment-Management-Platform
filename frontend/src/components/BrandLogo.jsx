export default function BrandLogo({ compact = false, light = false }) {
  return (
    <span className={`brand-logo ${compact ? "brand-logo-compact" : ""} ${light ? "brand-logo-light" : ""}`} aria-label="CodeVignexa">
      <svg className="brand-logo-mark" viewBox="0 0 44 44" aria-hidden="true">
        <path d="M27.7 5.5 12.1 21.2a1.8 1.8 0 0 0 0 2.5l15.6 15.6" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round"/>
        <path d="m30.1 12.1 8 9.1-8 9.2" fill="none" stroke="var(--brand-accent)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
        <circle cx="9.2" cy="22.4" r="3.2" fill="var(--brand-accent)"/>
      </svg>
      <span className="brand-wordmark">
        <strong>CodeVignexa</strong>
        {!compact && <small>Code. Solve. Execute. Achieve.</small>}
      </span>
    </span>
  );
}
