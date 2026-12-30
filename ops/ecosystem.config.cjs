module.exports = {
  apps: [
    {
      name: 'foxmarket-api',
      cwd: __dirname,
      script: 'dist/api.mjs',
      exec_mode: 'fork',
      instances: 1,
      restart_delay: 5000,
      env: { NODE_ENV: 'production', API_PORT: '4100', TRUST_LOCAL_PROXY: '1' },
    },
  ],
}
