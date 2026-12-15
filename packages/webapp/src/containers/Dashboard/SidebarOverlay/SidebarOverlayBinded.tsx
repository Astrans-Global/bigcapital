// @ts-nocheck
import React from 'react';
import * as R from 'ramda';
import intl from 'react-intl-universal';

import { SidebarOverlay } from './SidebarOverlay';
import { withDashboardSidebarActions } from '@/containers/Dashboard/Sidebar/withDashboardSidebarActions';
import { withDashboardSidebar } from '@/containers/Dashboard/Sidebar/withDashboardSidebar';

import { useSubSidebarMenu } from '../Sidebar/hooks';
import { SidebarReportTopicParent } from '../Sidebar/interfaces';
import { useSidebarSubmnuActions } from '@/hooks/state';

/**
 * Dashboard sidebar menu.
 * @returns {JSX.Element}
 */
function SidebarOverlayBindedRoot({
  // #withDashboardSidebar
  sidebarSubmenuOpen,
  sidebarSubmenuId,

  // #withDashboardSidebarActions
  closeDashboardSidebarSubmenu,
}) {
  const handleSidebarClosing = React.useCallback(() => {
    closeDashboardSidebarSubmenu();
  }, []);

  return (
    <SidebarOverlayBindedRouter
      sidebarSubmenuId={sidebarSubmenuId}
      isOpen={sidebarSubmenuOpen}
      onClose={handleSidebarClosing}
    />
  );
}

/**
 * Dashboard sidebar submenu router.
 */
function SidebarOverlayBindedRouter({ sidebarSubmenuId, ...rest }) {
  const sidebarItems = useSubSidebarMenu(sidebarSubmenuId);
  const { openSidebarSubmenu } = useSidebarSubmnuActions();
  const parentId = SidebarReportTopicParent[sidebarSubmenuId];
  const onBack = parentId
    ? () => openSidebarSubmenu({ submenuId: parentId })
    : null;
  // react-intl-universal returns '' for a missing key, so keep an English fallback.
  const backLabel = intl.get('sidebar.back_to_reports') || '← Back to reports';

  return (
    <SidebarOverlay
      items={sidebarItems}
      onBack={onBack}
      backLabel={backLabel}
      {...rest}
    />
  );
}

/**
 * Sidebar overlay binded with redux.
 */
export const SidebarOverlayBinded = R.compose(
  withDashboardSidebar(({ sidebarSubmenuOpen, sidebarSubmenuId }) => ({
    sidebarSubmenuOpen,
    sidebarSubmenuId,
  })),
  withDashboardSidebarActions,
)(SidebarOverlayBindedRoot);
