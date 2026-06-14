import { Router, type Request, type Response } from 'express'
import { findUserByEmail } from '../data/users.js'

const router = Router()

router.post('/register', async (req: Request, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '注册功能暂未开放',
  })
})

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body
  
  if (!email) {
    res.status(400).json({
      success: false,
      error: '邮箱不能为空',
    })
    return
  }
  
  const user = findUserByEmail(email)
  
  if (!user) {
    res.status(401).json({
      success: false,
      error: '邮箱或密码错误',
    })
    return
  }
  
  const token = `mock-token-${user.id}-${Date.now()}`
  
  res.json({
    success: true,
    data: {
      user,
      token,
    },
    message: '登录成功',
  })
})

router.post('/logout', async (req: Request, res: Response): Promise<void> => {
  res.json({
    success: true,
    message: '退出登录成功',
  })
})

router.get('/me', async (req: Request, res: Response): Promise<void> => {
  const token = req.headers.authorization?.replace('Bearer ', '')
  
  if (!token) {
    res.status(401).json({
      success: false,
      error: '未登录',
    })
    return
  }
  
  const userId = token.split('-')[2]
  const user = findUserByEmail(userId)
  
  res.json({
    success: true,
    data: user || null,
  })
})

export default router
