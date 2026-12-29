import React from "react";

export const BrandMark: React.FC<{size?: number; className?: string}> = ({size = 28, className}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    className={className}
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <linearGradient id="mn-brand-grad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ff8a5b" />
        <stop offset="1" stopColor="#e64a3b" />
      </linearGradient>
    </defs>
    <rect width="64" height="64" rx="16" fill="url(#mn-brand-grad)" />
    <path
      d="M18 46V18h7.2v10.6h11.6V18H44v28h-7.2V35.2H25.2V46z"
      fill="#ffffff"
    />
    <circle cx="49" cy="15" r="5" fill="#ffe6a7" />
  </svg>
);

export const Brand: React.FC<{compact?: boolean}> = ({compact}) => (
  <div className="brand" aria-label="浩Nice 本地版">
    <BrandMark size={28} />
    {!compact && (
      <>
        <span className="brand-name">浩Nice</span>
        <span className="brand-badge">本地版</span>
      </>
    )}
  </div>
);
