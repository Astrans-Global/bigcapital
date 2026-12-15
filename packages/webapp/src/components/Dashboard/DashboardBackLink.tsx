// @ts-nocheck
import React from 'react';
import withBreadcrumbs from 'react-router-breadcrumbs-hoc';
import { useHistory, useLocation } from 'react-router-dom';
import { reportTopicByPath } from '@/constants/reportRoutes';

import { If, Icon } from '@/components';
import { FormattedMessage as T } from '@/components';
import { withDashboard } from '@/containers/Dashboard/withDashboard';
import { compose } from '@/utils';

function DashboardBackLink({ dashboardBackLink, breadcrumbs }) {
  const history = useHistory();
  const { pathname } = useLocation();
  const crumb = breadcrumbs[breadcrumbs.length - 2];

  const handleClick = (event) => {
    const topicId = reportTopicByPath(pathname);
    const url = topicId
      ? `/home/reports/${topicId}`
      : typeof dashboardBackLink === 'string'
        ? dashboardBackLink
        : crumb.match.url;
    history.push(url);
    event.preventDefault();
  };

  return (
    <If condition={dashboardBackLink && crumb}>
      <div class="dashboard__back-link">
        <a href="#no-link" onClick={handleClick}>
          <Icon icon={'arrow-left'} iconSize={18} /> <T id={'back_to_list'} />
        </a>
      </div>
    </If>
  );
}

export default compose(
  withBreadcrumbs([]),
  withDashboard(({ dashboardBackLink }) => ({
    dashboardBackLink,
  })),
)(DashboardBackLink);
