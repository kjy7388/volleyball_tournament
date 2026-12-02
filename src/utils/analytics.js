const PUBLIC_PAGE = /^\/(volleyball|dodgeball)(\/(groups|bracket|schedule|teams))?\/?$/;

// Fail closed: only the ten public views may send anonymous page views.
// Redirect aliases are collected at their canonical destination, not twice.
export function publicPageBeforeSend(event) {
  if (event.type !== "pageview") return null;
  try {
    const url = new URL(event.url);
    if (!PUBLIC_PAGE.test(url.pathname)) return null;
    url.search = "";
    url.hash = "";
    return { ...event, url: url.href };
  } catch {
    return null;
  }
}
