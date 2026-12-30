'use strict';
const { authed, send } = require('../lib/common');
module.exports = async (req, res) => {
  if (!authed(req)) return send(res, 401, { error: 'auth' });
  send(res, 200, { ai: !!process.env.GEMINI_API_KEY || process.env.ACC_MOCK_AI === '1', db: !!process.env.DATABASE_URL || process.env.ACC_MEMORY === '1' });
};
