import { mockTrips, mockFlights, mockHotels } from '../../src/mock/index.js';
import type { TripApplication } from '../../src/types/index.js';

export let trips = [...mockTrips];
export const flights = [...mockFlights];
export const hotels = [...mockHotels];

let tripIdCounter = 100;

export function getAllTrips() {
  return trips;
}

export function getTripById(id: string) {
  return trips.find(t => t.id === id);
}

export function getUserTrips(userId: string) {
  return trips.filter(t => t.userId === userId).sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function getDepartmentTrips(departmentId: string) {
  return trips.filter(t => t.departmentId === departmentId);
}

export function createTrip(tripData: Omit<TripApplication, 'id' | 'createdAt' | 'updatedAt'>) {
  const newTrip: TripApplication = {
    ...tripData,
    id: `trip-${++tripIdCounter}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  trips.unshift(newTrip);
  return newTrip;
}

export function updateTripStatus(id: string, status: TripApplication['status']) {
  const trip = trips.find(t => t.id === id);
  if (trip) {
    trip.status = status;
    trip.updatedAt = new Date().toISOString();
  }
  return trip;
}

export function getRecommendedFlights(origin?: string, destination?: string, date?: string) {
  let result = [...flights];
  if (origin) result = result.filter(f => f.departure === origin);
  if (destination) result = result.filter(f => f.arrival === destination);
  if (date) result = result.filter(f => (f as any).date === date || (f.departTime && f.departTime.startsWith(date)));
  return result.sort((a, b) => {
    const scoreA = (a.isRecommended ? 100 : 0) + a.rating * 20 - a.price / 100;
    const scoreB = (b.isRecommended ? 100 : 0) + b.rating * 20 - b.price / 100;
    return scoreB - scoreA;
  });
}

export function getRecommendedHotels(destination?: string, checkIn?: string, checkOut?: string) {
  let result = [...hotels];
  if (destination) {
    result = result.filter(h => {
      const dest = destination.toLowerCase();
      return (
        (h.city || '').toLowerCase() === dest ||
        (h.address || '').toLowerCase().includes(dest) ||
        h.name.toLowerCase().includes(dest) ||
        dest.includes((h.city || '').toLowerCase())
      );
    });
  }
  if (checkIn) result = result.filter(h => !h.checkIn || h.checkIn === checkIn);
  return result.sort((a, b) => {
    const scoreA = (a.isRecommended ? 100 : 0) + a.rating * 15 - a.price / 50 + (a.freeCancellation ? 20 : 0);
    const scoreB = (b.isRecommended ? 100 : 0) + b.rating * 15 - b.price / 50 + (b.freeCancellation ? 20 : 0);
    return scoreB - scoreA;
  });
}

export function getTripStats() {
  const totalTrips = trips.length;
  const totalCost = trips.reduce((sum, t) => sum + t.estimatedCost, 0);
  const pendingCount = trips.filter(t => t.status === 'pending').length;
  const approvedCount = trips.filter(t => t.status === 'approved' || t.status === 'booked' || t.status === 'completed').length;
  
  return {
    totalTrips,
    totalCost,
    pendingCount,
    approvedCount,
    approvalRate: totalTrips > 0 ? Math.round((approvedCount / totalTrips) * 100) : 0,
  };
}
