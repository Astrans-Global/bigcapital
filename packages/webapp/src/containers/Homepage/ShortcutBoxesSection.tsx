// @ts-nocheck
import React from 'react';
import { Link } from 'react-router-dom';
import { For } from '@/components';
import iconPaths from '@/static/json/icons';

import { useFilterShortcutBoxesSection } from './components';

function TileGlyph({ name }) {
  const spec = iconPaths[name];
  const gradientId = `tile-face-${React.useId().replace(/:/g, '')}`;
  if (!spec || !spec.path) return null;

  return (
    <svg
      className="homepage-tiles__svg"
      viewBox={spec.viewBox || '0 0 64 64'}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="18%" y1="0%" x2="82%" y2="100%">
          <stop offset="0%" stopColor="var(--tile-shine)" />
          <stop offset="46%" stopColor="var(--tile-face)" />
          <stop offset="100%" stopColor="var(--tile-deep)" />
        </linearGradient>
      </defs>
      <g className="homepage-tiles__extrude" transform="translate(1.6 2.4)">
        {spec.path.map((d, index) => (
          <path key={`shade-${index}`} d={d} fillRule="evenodd" />
        ))}
      </g>
      <g>
        {spec.path.map((d, index) => (
          <path
            key={`face-${index}`}
            d={d}
            fill={`url(#${gradientId})`}
            fillRule="evenodd"
            stroke="var(--tile-shine)"
            strokeWidth="0.45"
            strokeLinejoin="round"
          />
        ))}
      </g>
    </svg>
  );
}

function ShortcutBox({ title, link, description, icon }) {
  return (
    <Link className="homepage-tiles__tile" to={link}>
      {icon ? (
        <span className="homepage-tiles__media">
          <TileGlyph name={icon} />
        </span>
      ) : null}
      <span className="homepage-tiles__copy">
        <span className="homepage-tiles__name">{title}</span>
        <span className="homepage-tiles__desc">{description}</span>
      </span>
    </Link>
  );
}

function ShortcutBoxes({ sectionTitle, shortcuts }) {
  return (
    <section className="homepage-tiles__section">
      <div className="homepage-tiles__title">{sectionTitle}</div>
      <div className="homepage-tiles__grid">
        <For render={ShortcutBox} of={shortcuts} />
      </div>
    </section>
  );
}

export function ShortcutBoxesSection({ section }) {
  const BoxSection = useFilterShortcutBoxesSection(section);
  return <For render={ShortcutBoxes} of={BoxSection} />;
}
