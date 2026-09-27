// Runs before first paint so the saved theme and app colour never flash. Keep the storage keys and
// accent list in sync with ThemeProvider. Gym Mode is not applied here: it only affects the active
// workout screen (see ActiveWorkout).
const THEME_SCRIPT = `
(function () {
  try {
    var theme = localStorage.getItem('fgc-theme') || 'system';
    var accent = localStorage.getItem('fgc-accent');
    var systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var isDark = theme === 'dark' || (theme === 'system' && systemDark);
    var root = document.documentElement;
    if (isDark) root.classList.add('dark');
    root.setAttribute('data-accent', accent === 'blue' || accent === 'orange' ? accent : 'teal');
  } catch (e) {}
})();
`;

export function ThemeScript({ nonce }: { nonce?: string }) {
  return <script nonce={nonce} dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />;
}
