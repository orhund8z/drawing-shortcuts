// Uses the installed Google Chrome, so no separate browser download is needed.
module.exports = {
  testDir: 'tests',
  fullyParallel: true,
  workers: 4,
  timeout: 10000,
  use: { channel: 'chrome', viewport: { width: 1400, height: 900 } },
};
