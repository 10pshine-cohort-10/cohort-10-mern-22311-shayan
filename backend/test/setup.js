// Loaded before the tests. They replace pool.query with a fake, so no MySQL is needed.
process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';
process.env.JWT_SECRET = 'secret-used-only-in-tests';
