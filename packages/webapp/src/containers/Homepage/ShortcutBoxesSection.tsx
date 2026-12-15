// @ts-nocheck
import React from 'react';
import { Link } from 'react-router-dom';
import iconPaths from '@/static/json/icons';
import claudeIcons from '@/static/json/tileIconsClaude';
import { TILE_ICON_SET } from '@/constants/tileIconSet';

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

function IsoGlyph({ spec }) {
  return (
    <svg
      className="homepage-tiles__svg homepage-tiles__svg--iso"
      viewBox={spec.viewBox}
      aria-hidden="true"
    >
      {spec.faces.map(([role, d], index) => (
        <path key={index} d={d} className={`iso-${role}`} />
      ))}
    </svg>
  );
}

function ShortcutBox({ title, link, description, icon }) {
  const uid = React.useId().replace(/:/g, '');
  const nameId = `tile-name-${uid}`;
  const descId = `tile-desc-${uid}`;
  const claudeSpec = TILE_ICON_SET === 'claude' ? claudeIcons[icon] : null;
  const hasGlyph = Boolean(
    claudeSpec || (icon && iconPaths[icon] && iconPaths[icon].path),
  );

  return (
    <Link
      className="homepage-tiles__tile"
      to={link}
      aria-labelledby={nameId}
      aria-describedby={description ? descId : undefined}
    >
      {hasGlyph ? (
        <span className="homepage-tiles__media">
          {claudeSpec ? <IsoGlyph spec={claudeSpec} /> : <TileGlyph name={icon} />}
        </span>
      ) : null}
      <span className="homepage-tiles__copy">
        <span id={nameId} className="homepage-tiles__name">
          {title}
        </span>
        {description ? (
          <span id={descId} className="homepage-tiles__desc">
            {description}
          </span>
        ) : null}
      </span>
    </Link>
  );
}

function ShortcutBoxesGroup({ sectionTitle, shortcuts }) {
  return (
    <section className="homepage-tiles__section">
      <div className="homepage-tiles__title">{sectionTitle}</div>
      <div className="homepage-tiles__grid">
        {shortcuts.map((shortcut, index) => (
          <ShortcutBox
            key={`${shortcut.link}-${index}`}
            title={shortcut.title}
            link={shortcut.link}
            description={shortcut.description}
            icon={shortcut.icon}
          />
        ))}
      </div>
    </section>
  );
}

/** Renders sections that are already permission-filtered. */
export function ShortcutBoxesList({ sections }) {
  return (
    <>
      {sections.map(({ sectionTitle, shortcuts }, index) => (
        <ShortcutBoxesGroup
          key={`${sectionTitle}-${index}`}
          sectionTitle={sectionTitle}
          shortcuts={shortcuts}
        />
      ))}
    </>
  );
}

/** Filters the given sections by permission/feature, then renders them. */
export function ShortcutBoxesSection({ section }) {
  const visibleSections = useFilterShortcutBoxesSection(section);
  return <ShortcutBoxesList sections={visibleSections} />;
}
