import { useEffect, useLayoutEffect, useState } from 'react';
import { context } from '@repo/react-kit/context';
import { FEATURE_NAME } from '../configuration/constraints';
import { createMediator } from '../core/mediator';
import { slugFromLocation } from '../domain/slug';

/** The visit: opens the link once and exposes what the visitor sees. */
export const [Provider, useContext] = context(FEATURE_NAME, () => {
  const [{ facade, register }] = useState(() =>
    createMediator(
      slugFromLocation(window.location.pathname, window.location.search),
    ),
  );

  useLayoutEffect(() => register(), [register]);

  useEffect(() => {
    facade.open();
  }, [facade]);

  return {
    view: facade.useView(),
    slug: facade.slug,
    password: facade.usePassword(),
    progress: facade.useProgress(),
    notice: facade.useNotice(),
    retry: facade.retry,
    reloadProgress: facade.reloadProgress,
    setProgress: facade.setProgress,
    completeLesson: facade.completeLesson,
    ratings: facade.useRatings(),
    rate: facade.rate,
    dismissNotice: facade.dismissNotice,
    submitPassword: facade.submitPassword,
  };
});
