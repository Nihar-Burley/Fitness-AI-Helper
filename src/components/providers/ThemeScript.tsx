const THEME_SCRIPT = `
(function () {
  try {
    var theme = localStorage.getItem('fgc-theme') || 'system';
    var gymMode = localStorage.getItem('fgc-gym-mode') === '1';
    var systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var isDark = theme === 'dark' || (theme === 'system' && systemDark);
    var root = document.documentElement;
    if (gymMode) {
      root.classList.add('gym');
    } else if (isDark) {
      root.classList.add('dark');
    }
  } catch (e) {}
})();
`;

export function ThemeScript({ nonce }: { nonce?: string }) {
  return <script nonce={nonce} dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />;
}
