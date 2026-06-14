import { Router, type Request, type Response } from 'express';
import { findUserByEmail, findUserById, getUsersByDepartment, getUsersByRole, users } from '../data/users.js';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  const { department, role } = req.query;
  let result = users;
  
  if (department) {
    result = getUsersByDepartment(department as string);
  }
  if (role) {
    result = getUsersByRole(role as string);
  }
  
  res.json({
    success: true,
    data: result,
  });
});

router.get('/:id', (req: Request, res: Response) => {
  const user = findUserById(req.params.id);
  if (!user) {
    res.status(404).json({ success: false, error: '用户不存在' });
    return;
  }
  res.json({ success: true, data: user });
});

router.post('/login', (req: Request, res: Response) => {
  const { email } = req.body;
  const user = findUserByEmail(email);
  
  if (!user) {
    res.status(401).json({ success: false, error: '邮箱或密码错误' });
    return;
  }
  
  res.json({
    success: true,
    data: {
      user,
      token: `mock-token-${user.id}`,
    },
  });
});

router.post('/logout', (req: Request, res: Response) => {
  res.json({ success: true, message: '退出成功' });
});

export default router;
