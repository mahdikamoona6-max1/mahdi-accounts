'use strict';
// Whitelist of document ids (also blocks __proto__ and friends).
module.exports = id => /^(cfg|debt|inst|recv|[xi]-\d{4}-\d{2})$/.test(id || '');
