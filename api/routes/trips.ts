import { Router, type Request, type Response } from 'express';
import {
  getAllTrips,
  getTripById,
  getUserTrips,
  getDepartmentTrips,
  createTrip,
  updateTripStatus,
  getRecommendedFlights,
  getRecommendedHotels,
  getTripStats,
} from '../data/trips.js';
import { createApproval, getTripApprovals, getApprovalLevels } from '../data/approvals.js';
import { findUserById } from '../data/users.js';
import { getDepartmentById } from '../data/departments.js';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  const { userId, departmentId, status, type } = req.query;
  let trips = getAllTrips();
  
  if (userId) {
    trips = getUserTrips(userId as string);
  }
  if (departmentId) {
    trips = getDepartmentTrips(departmentId as string);
  }
  if (status) {
    trips = trips.filter(t => t.status === status);
  }
  if (type) {
    trips = trips.filter(t => t.type === type);
  }
  
  res.json({
    success: true,
    data: trips,
  });
});

router.get('/stats', (req: Request, res: Response) => {
  const stats = getTripStats();
  res.json({ success: true, data: stats });
});

router.get('/recommend/flights', (req: Request, res: Response) => {
  const { origin, destination, date, tripId } = req.query;
  let flights;
  if (tripId) {
    const trip = getTripById(tripId as string);
    if (trip) {
      flights = getRecommendedFlights(trip.origin, trip.destination, trip.startDate);
    } else {
      flights = [];
    }
  } else {
    flights = getRecommendedFlights(origin as string, destination as string, date as string);
  }
  res.json({
    success: true,
    data: flights,
  });
});

router.get('/recommend/hotels', (req: Request, res: Response) => {
  const { destination, checkIn, checkOut, tripId } = req.query;
  let hotels;
  if (tripId) {
    const trip = getTripById(tripId as string);
    if (trip) {
      hotels = getRecommendedHotels(trip.destination, trip.startDate, trip.endDate);
    } else {
      hotels = [];
    }
  } else {
    hotels = getRecommendedHotels(destination as string, checkIn as string, checkOut as string);
  }
  res.json({
    success: true,
    data: hotels,
  });
});

router.get('/:id/recommend/flights', (req: Request, res: Response) => {
  const trip = getTripById(req.params.id);
  if (!trip) {
    res.status(404).json({ success: false, error: '出差申请不存在' });
    return;
  }
  const flights = getRecommendedFlights(trip.origin, trip.destination, trip.startDate);
  res.json({ success: true, data: flights });
});

router.get('/:id/recommend/hotels', (req: Request, res: Response) => {
  const trip = getTripById(req.params.id);
  if (!trip) {
    res.status(404).json({ success: false, error: '出差申请不存在' });
    return;
  }
  const hotels = getRecommendedHotels(trip.destination, trip.startDate, trip.endDate);
  res.json({ success: true, data: hotels });
});

router.get('/:id', (req: Request, res: Response) => {
  const trip = getTripById(req.params.id);
  if (!trip) {
    res.status(404).json({ success: false, error: '出差申请不存在' });
    return;
  }
  res.json({ success: true, data: trip });
});

router.post('/', (req: Request, res: Response) => {
  const tripData = req.body;
  const user = findUserById(tripData.userId);
  const dept = getDepartmentById(tripData.departmentId);
  
  if (!user) {
    res.status(400).json({ success: false, error: '用户不存在' });
    return;
  }
  
  const newTrip = createTrip({
    ...tripData,
    userName: user.name,
    departmentName: dept?.name || '',
    status: 'pending',
    currentApprovalLevel: 1,
  });
  
  const approvalLevels = getApprovalLevels(newTrip.type, newTrip.estimatedCost);
  
  createApproval({
    tripId: newTrip.id,
    approverId: dept?.managerId || '',
    approverName: findUserById(dept?.managerId || '')?.name || '',
    approverRole: 'manager',
    level: 1,
    status: 'pending',
    createdAt: new Date().toISOString(),
  });
  
  res.status(201).json({
    success: true,
    data: {
      trip: newTrip,
      approvalLevels,
    },
  });
});

router.patch('/:id/status', (req: Request, res: Response) => {
  const { status } = req.body;
  const trip = updateTripStatus(req.params.id, status);
  
  if (!trip) {
    res.status(404).json({ success: false, error: '出差申请不存在' });
    return;
  }
  
  res.json({ success: true, data: trip });
});

router.get('/:id/approvals', (req: Request, res: Response) => {
  const approvals = getTripApprovals(req.params.id);
  res.json({ success: true, data: approvals });
});

router.post('/:id/book', (req: Request, res: Response) => {
  const { flightId, hotelId } = req.body;
  const trip = updateTripStatus(req.params.id, 'booked');
  
  if (!trip) {
    res.status(404).json({ success: false, error: '出差申请不存在' });
    return;
  }
  
  res.json({
    success: true,
    data: {
      trip,
      message: '预订成功',
    },
  });
});

export default router;
