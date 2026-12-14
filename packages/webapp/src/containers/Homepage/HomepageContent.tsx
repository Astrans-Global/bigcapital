// @ts-nocheck
import React from 'react';
import { homepageSections, reportTopics } from '@/constants/homepageOptions';
import { useAbilityContext } from '@/hooks';
import { useFeatureCan } from '@/hooks/state';
import { shortcutVisible } from './components';
import { ShortcutBoxesSection } from './ShortcutBoxesSection';
import '@/style/pages/HomePage/HomePage.scss';

export function HomepageContent() {
  const ability = useAbilityContext();
  const { featureCan } = useFeatureCan();
  const reportShortcuts = reportTopics
    .filter((topic) =>
      topic.sections.some((section) =>
        section.shortcuts.some((shortcut) =>
          shortcutVisible(ability, featureCan, shortcut),
        ),
      ),
    )
    .map((topic) => ({
      title: topic.title,
      description: topic.description,
      link: `/home/reports/${topic.id}`,
      icon: topic.icon,
    }));

  const sections = reportShortcuts.length
    ? [
        ...homepageSections,
        { sectionTitle: 'Reports', shortcuts: reportShortcuts },
      ]
    : homepageSections;

  return (
    <div className="homepage-tiles">
      <ShortcutBoxesSection section={sections} />
    </div>
  );
}
