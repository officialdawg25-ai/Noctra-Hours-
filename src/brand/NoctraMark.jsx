import React from 'react';
import { BIRD, BIRD_ORDER, BIRD_VIEWBOX, WORDMARK_PATH, WORDMARK_VIEWBOX } from './logoData.js';

const points = pts => pts.map(p => p.join(',')).join(' ');

// The Noctra Hours origami bird, traced from the supplied logo artwork.
export default function NoctraMark({ className = '', title }) {
  return (
    <svg className={'noctra-mark ' + className} viewBox={BIRD_VIEWBOX} xmlns="http://www.w3.org/2000/svg"
      role={title ? 'img' : undefined} aria-hidden={title ? undefined : 'true'} focusable="false" fill="currentColor">
      {title ? <title>{title}</title> : null}
      {BIRD_ORDER.map(k => <polygon key={k} points={points(BIRD[k])} />)}
    </svg>
  );
}

// The inline "NOCTRA HOURS" wordmark from the same artwork.
export function NoctraWordmark({ className = '', title }) {
  return (
    <svg className={'noctra-wordmark ' + className} viewBox={WORDMARK_VIEWBOX} xmlns="http://www.w3.org/2000/svg"
      role={title ? 'img' : undefined} aria-hidden={title ? undefined : 'true'} focusable="false" fill="currentColor">
      {title ? <title>{title}</title> : null}
      <path fillRule="evenodd" d={WORDMARK_PATH} />
    </svg>
  );
}
