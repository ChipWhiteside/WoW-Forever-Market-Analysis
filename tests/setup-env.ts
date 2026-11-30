// Tests never read deployment settings from the machine they run on: a SITE_PASSWORD, DATA_KEY or GitHub setting in
// the shell (for example a cloud workspace configured for the live site) would switch on login or the cloud store.
for (const k of ['SITE_PASSWORD', 'SESSION_SECRET', 'VERCEL_SESSION_SECRET', 'DATA_KEY', 'GITHUB_TOKEN', 'GITHUB_REPO', 'STORE', 'DISCORD_WEBHOOK_URL', 'DISCORD_DEV_WEBHOOK_URL', 'APP_URL']) delete process.env[k];
