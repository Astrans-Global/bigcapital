// @ts-nocheck
import { isEmpty } from 'lodash';
import { useAbilityContext } from '@/hooks';
import { useFeatureCan } from '@/hooks/state';

export function shortcutVisible(ability, featureCan, shortcut) {
  if (shortcut.feature && !featureCan(shortcut.feature)) {
    return false;
  }
  if (shortcut.subject && shortcut.ability) {
    return ability.can(shortcut.ability, shortcut.subject);
  }
  return true;
}

export const useFilterShortcutBoxesSection = (section) => {
  const ability = useAbilityContext();
  const { featureCan } = useFeatureCan();

  return section
    .map(({ sectionTitle, shortcuts }) => {
      const visible = shortcuts.filter((shortcut) =>
        shortcutVisible(ability, featureCan, shortcut),
      );
      return {
        sectionTitle,
        shortcuts: visible,
      };
    })
    .filter(({ shortcuts }) => !isEmpty(shortcuts));
};
