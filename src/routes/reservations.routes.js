import { Router } from 'express';
import * as reservationController from '../controllers/reservation.controller.js';
import { validate } from '../middlewares/validate.middleware.js';
import { reservationSchema } from '../schemas/reservation.schema.js';

const router = Router();

router.get('/', reservationController.list);
router.post('/', validate(reservationSchema), reservationController.create);

export default router;
