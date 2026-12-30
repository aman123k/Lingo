/**
 * Pages that show the fixed mobile top bar and bottom tab bar (rendered by Sidebar below 950px).
 * Chat and detail pages hide them and use their own header and message box instead.
 */
const MOBILE_BAR_PATHS = new Set([
  "/",
  "/explore",
  "/progress",
  "/words",
  "/learning-modes/debates",
  "/learning-modes/roleplays",
  "/learning-modes/travels",
  "/learning-modes/characters",
  "/learning-modes/business-coach",
]);

export const hasMobileBars = (pathname: string | null) =>
  Boolean(pathname && MOBILE_BAR_PATHS.has(pathname));
