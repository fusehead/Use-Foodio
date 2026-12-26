// One command starts every Foodio worker:   pm2 start ecosystem.config.cjs && pm2 save
// (run it inside the push-worker folder, next to serviceAccountKey.json)
const app = (name, script) => ({ name, script, cwd: __dirname, autorestart: true, max_restarts: 20, restart_delay: 3000 });

module.exports = {
  apps: [
    app('foodio-push', 'worker.js'),              // admin broadcasts / scheduled pushes
    app('foodio-guard', 'order-guard.js'),        // order safety checks
    app('foodio-mail', 'mail-worker.js'),         // e-mails
    app('foodio-alert', 'order-alert.js'),        // restaurant: loud new-order alarm
    app('foodio-dispatch', 'dispatch-alert.js'),  // rider: loud delivery-request alarm
    app('foodio-status', 'order-status-push.js'), // customer: order status push
    app('foodio-chat', 'chat-push.js'),           // chat messages push
    app('foodio-rating', 'rating-sync.js'),       // real restaurant ratings
    app('foodio-timeout', 'order-timeout.js'),    // auto-cancel orders the restaurant ignores
    app('foodio-otp', 'otp-api.js'),              // mobile-number login: sends and checks the SMS codes
  ],
};
