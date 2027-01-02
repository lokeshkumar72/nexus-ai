export default function AuthFooter() {
  return (
    <footer className="auth-footer">
      <span>Designed and Developed by</span>
      <a
        className="auth-footer-link"
        href="https://www.instagram.com/gitpush_with.lokesh/"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Visit gitpush_with.lokesh on Instagram"
      >
        <span>gitpush_with.lokesh</span>
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r=".75" fill="currentColor" stroke="none" />
        </svg>
      </a>
    </footer>
  );
}
