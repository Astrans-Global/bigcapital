// @ts-nocheck
import React from 'react';
import { Icon } from '@/components';
import { Link } from 'react-router-dom';
import { For } from '@/components';

import { useFilterShortcutBoxesSection } from './components';

function ShortcutBox({ title, link, description, icon }) {
  return (
    <Link className="homepage-tiles__tile" to={link}>
      {icon ? (
        <Icon
          className="homepage-tiles__icon"
          icon={icon}
          iconSize={28}
          color="currentColor"
        />
      ) : null}
      <div className="homepage-tiles__name">{title}</div>
      <p className="homepage-tiles__desc">{description}</p>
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
