module.exports = {
  apps: [
    {
      name: "snaplingo-proxy",
      cwd: __dirname,
      script: "server.js",
      interpreter: "/www/server/nodejs/v24.15.0/bin/node",
      node_args: "--env-file=.env",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "200M",
      env: {
        NODE_ENV: "production"
      }
    }
  ]
};
