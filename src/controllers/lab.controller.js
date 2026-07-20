import * as labService from '../services/lab.service.js';

/**
 * Parsea `req`/`res` y delega la lógica de negocio a `lab.service.js`. Cero
 * SQL, cero lógica de negocio compleja (routes -> controllers -> services).
 */

export async function list(req, res, next) {
  try {
    const labs = await labService.listLabs();
    return res.status(200).json(labs);
  } catch (err) {
    return next(err);
  }
}

export async function getOne(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'id inválido' });
    }

    const lab = await labService.getLab(id);
    if (!lab) {
      return res.status(404).json({ error: 'Laboratorio no encontrado' });
    }
    return res.status(200).json(lab);
  } catch (err) {
    return next(err);
  }
}

export async function create(req, res, next) {
  try {
    const lab = await labService.createLab(req.body);
    return res.status(201).json(lab);
  } catch (err) {
    return next(err);
  }
}

export async function update(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'id inválido' });
    }

    const lab = await labService.updateLab(id, req.body);
    if (!lab) {
      return res.status(404).json({ error: 'Laboratorio no encontrado' });
    }
    return res.status(200).json(lab);
  } catch (err) {
    return next(err);
  }
}

export async function remove(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'id inválido' });
    }

    const deleted = await labService.deleteLab(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Laboratorio no encontrado' });
    }
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}
