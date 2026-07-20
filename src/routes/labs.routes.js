import { Router } from 'express';
import * as labController from '../controllers/lab.controller.js';
import { validate } from '../middlewares/validate.middleware.js';
import { labSchema } from '../schemas/lab.schema.js';

const router = Router();

router.get('/', labController.list);
router.get('/:id', labController.getOne);
router.post('/', validate(labSchema), labController.create);
router.put('/:id', validate(labSchema), labController.update);
router.delete('/:id', labController.remove);

export default router;
