// FlipPlayd — home page behaviour for the light layout.
// The old home sidebar and home header are gone; the top bar handles navigation
// and search. Home only hides the "Up next" and "Your most played" rows while
// they have no cards.

export function initHome(root) {
  /* The router passes the .view wrapper; the home root sits one level inside. */
  const scope = root && root.matches && root.matches('[data-nh]') ? root : (root && root.querySelector ? root.querySelector('[data-nh]') : null);
  if (!scope) return null;
  const upNextRow = scope.querySelector('[data-nh-upnext]');
  const mostPlayedRow = scope.querySelector('[data-nh-mostp]');
  const syncRows = () => {
    if (upNextRow) upNextRow.hidden = !upNextRow.querySelector('.nh-card');
    if (mostPlayedRow) mostPlayedRow.hidden = !mostPlayedRow.querySelector('.nh-card');
  };
  syncRows();
  return null;
}
