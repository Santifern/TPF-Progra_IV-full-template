import * as labModel from '../models/lab.model.js';

/**
 * Lógica de negocio de laboratorios. Delega toda la persistencia al model
 * (capa services -> models). Cero acceso directo a `pg`, cero conocimiento
 * de Express (`req`/`res`).
 */

export function listLabs() {
  return labModel.findAll();
}

export function getLab(id) {
  return labModel.findById(id);
}

export function createLab(data) {
  return labModel.create(data);
}

export function updateLab(id, data) {
  return labModel.update(id, data);
}

export function deleteLab(id) {
  return labModel.remove(id);
}
