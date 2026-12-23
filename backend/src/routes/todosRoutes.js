const router = require('express').Router();
const auth = require('../middleware/auth');
const announce = require('../middleware/announce');
const controller = require('../controllers/todosController');

router.use(auth);
router.use(announce('todos:changed'));

router.get('/', controller.list);
router.post('/', controller.create);
router.patch('/:id', controller.setDone);
router.delete('/:id', controller.remove);

module.exports = router;
