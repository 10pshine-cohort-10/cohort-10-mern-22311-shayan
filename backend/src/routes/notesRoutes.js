const router = require('express').Router();
const auth = require('../middleware/auth');
const announce = require('../middleware/announce');
const controller = require('../controllers/notesController');

router.use(auth); // every notes route needs a logged-in user
router.use(announce('notes:changed'));

router.get('/', controller.list);
router.post('/', controller.create);
router.get('/stats', controller.stats); // before /:id, or "stats" would be read as an id
router.post('/tidy', controller.tidyBoard);
router.get('/:id', controller.get);
router.put('/:id', controller.update);
router.patch('/:id/pin', controller.setPinned);
router.patch('/:id/position', controller.setPosition);
router.delete('/:id', controller.moveToTrash);
router.post('/:id/restore', controller.restore);
router.delete('/:id/forever', controller.deleteForever);

module.exports = router;
