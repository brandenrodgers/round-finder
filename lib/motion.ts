/**
 * Names shared between components and `app/motion.css`, which holds the
 * keyframes and view-transition styles they refer to.
 */

const MAX_STAGGER = 8;

/** A card rising into the results list, each a beat after the one before it. */
export const cardEnterClass = (index: number): string =>
  `rf-card-in rf-stagger-${Math.min(index, MAX_STAGGER)}`;

/** The same name on a card's photo and on the course page lets one grow into the other. */
export const photoTransitionName = (courseId: string): string => `course-photo-${courseId}`;

/** The sticky results toolbar, kept in place while content moves beneath it. */
export const TOOLBAR_TRANSITION_NAME = "rf-toolbar";
