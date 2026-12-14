// @ts-nocheck
import React, { useEffect } from 'react';
import { Link, Redirect, useParams } from 'react-router-dom';
import { DashboardInsider } from '@/components/Dashboard';
import { reportTopics } from '@/constants/homepageOptions';
import { withDashboardActions } from '@/containers/Dashboard/withDashboardActions';
import { useFilterShortcutBoxesSection } from './components';
import { ShortcutBoxesSection } from './ShortcutBoxesSection';
import '@/style/pages/HomePage/HomePage.scss';

function HomepageReportTopicContent({ topic }) {
  const sections = useFilterShortcutBoxesSection(topic.sections);

  return (
    <div className="homepage-tiles">
      <Link className="homepage-tiles__back" to="/">
        ← Back to home
      </Link>
      <h1 className="homepage-tiles__heading">{topic.title}</h1>
      {sections.length ? (
        <ShortcutBoxesSection section={topic.sections} />
      ) : (
        <p className="homepage-tiles__empty">
          You do not have access to these reports.
        </p>
      )}
    </div>
  );
}

function HomepageReportTopicRoot({ changePageTitle }) {
  const { topic: topicId } = useParams();
  const topic = reportTopics.find((item) => item.id === topicId);

  useEffect(() => {
    changePageTitle(topic ? topic.title : 'Reports');
  }, [topic, changePageTitle]);

  if (!topic) {
    return <Redirect to="/" />;
  }

  return (
    <DashboardInsider name="homepage-reports">
      <HomepageReportTopicContent topic={topic} />
    </DashboardInsider>
  );
}

export const HomepageReportTopic = withDashboardActions(HomepageReportTopicRoot);
