// @ts-nocheck
import React from 'react';
import * as R from 'ramda';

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

  return (
    <SidebarOverlay
      items={sidebarItems}
      onBack={onBack}
      backLabel="← Back to reports"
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
