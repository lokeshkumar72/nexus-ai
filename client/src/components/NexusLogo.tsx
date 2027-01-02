import { useId } from "react";

export default function NexusLogo() {
  const instanceId = useId().replace(/:/g, "");
  const gradientId = `nexus-mark-${instanceId}`;
  const surfaceId = `nexus-surface-${instanceId}`;
  const glowId = `nexus-glow-${instanceId}`;

  return (
    <svg
      className="nexus-logo"
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradientId} x1="9" y1="9" x2="39" y2="39">
          <stop stopColor="#67E8F9" />
          <stop offset=".52" stopColor="#A78BFA" />
          <stop offset="1" stopColor="#F0ABFC" />
        </linearGradient>
        <linearGradient id={surfaceId} x1="9" y1="5" x2="39" y2="43">
          <stop stopColor="#C4B5FD" stopOpacity=".3" />
          <stop offset="1" stopColor="#111229" stopOpacity=".15" />
        </linearGradient>
        <filter id={glowId} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.1" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <path
        d="M24 4 41 13.8v20.4L24 44 7 34.2V13.8L24 4Z"
        fill={`url(#${surfaceId})`}
        stroke={`url(#${gradientId})`}
        strokeWidth="1.5"
      />
      <path
        d="M14 32V16l20 16V16"
        stroke="#111229"
        strokeWidth="7.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 32V16l20 16V16"
        stroke={`url(#${gradientId})`}
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        filter={`url(#${glowId})`}
      />
      <circle cx="14" cy="16" r="2.3" fill="white" />
      <circle cx="34" cy="32" r="2.3" fill="#67E8F9" />
      <circle cx="24" cy="24" r="1.5" fill="white" />
      <path
        d="m36 7 .9 2.5 2.5.9-2.5.9L36 14l-.9-2.7-2.5-.9 2.5-.9L36 7Z"
        fill="white"
      />
    </svg>
  );
}
