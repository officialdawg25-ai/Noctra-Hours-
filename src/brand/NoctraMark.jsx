import React from 'react';

// Noctra Hours mark — the filament hand from THE EMERGENCE, reduced to a symbol:
// five strands rise from the wrist, converge at the palm light, and open into
// fingers tipped with light nodes.
export default function NoctraMark({ className = '', title }) {
  return (
    <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" role={title ? 'img' : undefined} aria-hidden={title ? undefined : 'true'} focusable="false">
      {title ? <title>{title}</title> : null}
      <g transform="translate(2.5 -0.5)">
        <g fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6">
          <path d="M10 45C12 39 15 34 19.2 29.6C14 25 10.5 19 9.5 11.5" />
          <path d="M12.6 45C14.6 39 16.8 34.2 19.8 29.4C20.8 21 22.6 13.5 25.5 6" />
          <path d="M15.2 45C16.8 39.2 18.4 34.4 20.4 29.6C25.6 22.8 30.8 16.6 37 10.5" />
          <path d="M17.8 45C18.8 39.6 19.8 34.8 21 30.2C27.6 27.6 34.6 24.4 42.5 21.5" />
          <path d="M20.4 45C20.6 40 20.9 35.4 21.4 31C27.4 32 33.6 33.2 40 35" />
        </g>
        <circle className="noctra-mark-halo" cx="20.4" cy="30" r="5.2" fill="#8bb8ff" opacity=".18" />
        <circle className="noctra-mark-light" cx="20.4" cy="30" r="2.7" fill="#8bb8ff" />
        <g fill="currentColor">
          <circle cx="9.5" cy="11.5" r="1.45" /><circle cx="25.5" cy="6" r="1.45" /><circle cx="37" cy="10.5" r="1.45" /><circle cx="42.5" cy="21.5" r="1.45" /><circle cx="40" cy="35" r="1.45" />
        </g>
      </g>
    </svg>
  );
}
