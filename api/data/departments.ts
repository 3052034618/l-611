import { mockDepartments, mockBudgets } from '../../src/mock/index.js';

export const departments = [...mockDepartments];
export const budgets = [...mockBudgets];

export function getAllDepartments() {
  return departments;
}

export function getDepartmentById(id: string) {
  return departments.find(d => d.id === id);
}

export function getDepartmentBudget(departmentId: string) {
  return budgets.find(b => b.departmentId === departmentId);
}

export function getAllBudgets() {
  return budgets;
}

export function updateBudget(departmentId: string, amount: number) {
  const budget = budgets.find(b => b.departmentId === departmentId);
  if (budget) {
    budget.usedBudget += amount;
  }
  return budget;
}
