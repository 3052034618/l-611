import { mockUsers } from '../../src/mock/index.js';

export const users = [...mockUsers];

export function findUserByEmail(email: string) {
  return users.find(u => u.email === email);
}

export function findUserById(id: string) {
  return users.find(u => u.id === id);
}

export function getUsersByDepartment(departmentId: string) {
  return users.filter(u => u.departmentId === departmentId);
}

export function getUsersByRole(role: string) {
  return users.filter(u => u.role === role);
}
