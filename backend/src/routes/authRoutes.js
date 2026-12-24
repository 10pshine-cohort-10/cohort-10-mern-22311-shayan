const router = require('express').Router();
const { rateLimit } = require('express-rate-limit');
const auth = require('../middleware/auth');
const controller = require('../controllers/authController');

// Slows down password guessing: 30 failed attempts per 15 minutes from one address
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  skipSuccessfulRequests: true,
  message: { success: false, message: 'Too many attempts, please try again later' },
});

// Someone with a stolen token could guess the current password here. Counted per account,
// because guesses can come from many addresses.
const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `user:${req.user.id}`,
  message: { success: false, message: 'Too many attempts, please try again later' },
});

router.post('/register', authLimiter, controller.register);
router.post('/login', authLimiter, controller.login);
router.get('/me', auth, controller.me);
router.put('/profile', auth, controller.updateProfile);
router.put('/password', auth, passwordLimiter, controller.changePassword);

module.exports = router;
