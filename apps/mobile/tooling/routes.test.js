// Checks that every screen route recovers from a render failure on its own: each route file under
// src/app, other than layouts and special files such as `+not-found`, exports an `ErrorBoundary`
// (plan 006, Decision 18). The app's own test checks what that boundary renders and logs.
const fs = require('node:fs');
const path = require('node:path');

const APP = path.resolve(__dirname, '../src/app');

/** Every screen route file: not a layout, and not a special file. */
function screenRoutes(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return screenRoutes(file);
    if (!/\.tsx?$/.test(entry.name) || /^[_+]/.test(entry.name)) return [];
    return [file];
  });
}

describe('screen routes', () => {
  const routes = screenRoutes(APP);

  it('finds the routes', () => {
    expect(routes.length).toBeGreaterThan(0);
  });

  it.each(routes.map((file) => [path.relative(APP, file), file]))(
    '%s exports an error boundary',
    (_name, file) => {
      expect(fs.readFileSync(file, 'utf8')).toMatch(/^export function ErrorBoundary\(/m);
    },
  );
});
