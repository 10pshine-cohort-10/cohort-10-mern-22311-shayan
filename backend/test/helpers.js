const jwt = require('jsonwebtoken');

// An Authorization header value for a logged-in user
const bearer = (id = 1, expiresIn = '1h') =>
  `Bearer ${jwt.sign({ id, email: 'sara@test.com' }, process.env.JWT_SECRET, { expiresIn })}`;

module.exports = { bearer };
