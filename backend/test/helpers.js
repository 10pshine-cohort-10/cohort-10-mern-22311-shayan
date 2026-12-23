const jwt = require('jsonwebtoken');

// An Authorization header value for a logged-in user
const bearer = (id = 1) =>
  `Bearer ${jwt.sign({ id, email: 'sara@test.com' }, process.env.JWT_SECRET)}`;

module.exports = { bearer };
