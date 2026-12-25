import React from 'react';

/**
 * Vector emblem matching the VizTags RFID tag + signal waves + gold swoosh logo.
 */
export function VizTagsMark({ className = 'h-7 w-7' }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Maroon orbital left swoosh */}
      <path
        d="M27 45C14 48 6 43 8 34C9.5 27.5 16.5 22 26 18"
        stroke="#5A010E"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {/* Gold orbital right swoosh */}
      <path
        d="M25 50C42 46 56 34 55 24C54.3 18.2 48.5 15.5 41 16.5"
        stroke="#F5C542"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {/* Tilted RFID Tag body */}
      <g transform="rotate(-24 32 32)">
        <path
          d="M19 18H36.5L47 32L36.5 46H19C16.8 46 15 44.2 15 42V22C15 19.8 16.8 18 19 18Z"
          fill="#5A010E"
        />
        {/* Tag punch hole */}
        <circle cx="22.5" cy="25.5" r="2.7" fill="#FFFFFF" />
        {/* RFID Signal dot & waves */}
        <circle cx="27.5" cy="36.5" r="2.2" fill="#FFFFFF" />
        <path
          d="M27.5 30.8C30.6 30.8 33.2 33.4 33.2 36.5"
          stroke="#FFFFFF"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <path
          d="M27.5 26.2C33.2 26.2 37.8 30.8 37.8 36.5"
          stroke="#FFFFFF"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <path
          d="M27.5 21.6C35.7 21.6 42.4 28.3 42.4 36.5"
          stroke="#FFFFFF"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
