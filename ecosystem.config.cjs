// PM2 process config — the Node server serves BOTH the API and the built
// React SPA (see server/index.js production block). Runs from the project
// directory, not /var/www.
module.exports = {
  apps: [{
    name: 'kidquest',
    script: './server/index.js',
    cwd: __dirname,
    env: {
      NODE_ENV: 'production',
      PORT: 5000,
    },
    instances: 1,
    exec_mode: 'fork',
    autorestart: true,
    watch: false,
    max_memory_restart: '250M',
  }],
}
