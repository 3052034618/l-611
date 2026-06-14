import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Plane,
  Hotel,
  Star,
  Clock,
  DollarSign,
  Check,
  ChevronDown,
  Filter,
  Award,
  ArrowRight,
  CalendarDays,
  Download,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { formatCurrency, formatTime, getHotelStar } from '@/utils';
import StatusBadge from '@/components/Badge/StatusBadge';
import type { Flight, Hotel as HotelType } from '@/types';

export default function TripRecommend() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { trips, flights, hotels, currentUser, bookTrip } = useAppStore();
  const [activeTab, setActiveTab] = useState<'flight' | 'hotel'>('flight');
  const [sortBy, setSortBy] = useState('recommend');
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 100000]);
  const [selectedFlight, setSelectedFlight] = useState<any>(null);
  const [selectedHotel, setSelectedHotel] = useState<any>(null);
  const [showCombo, setShowCombo] = useState(true);
  const [cabinFilter, setCabinFilter] = useState<string[]>([]);
  const [airlineFilter, setAirlineFilter] = useState<string[]>([]);
  const [starFilter, setStarFilter] = useState<number[]>([]);

  const trip = trips.find(t => t.id === id);

  const matchedFlights = useMemo(() => {
    if (!trip) return [];
    return flights.filter(f => {
      if (f.departure !== trip.origin || f.arrival !== trip.destination) return false;
      if (f.date && f.date !== trip.startDate) return false;
      return true;
    });
  }, [flights, trip]);

  const matchedHotels = useMemo(() => {
    if (!trip) return [];
    return hotels.filter(h => {
      const dest = trip.destination;
      const cityMatch = (h.city || '') === dest || (h.address || '').includes(dest) || h.name.includes(dest);
      if (!cityMatch) return false;
      if (h.checkIn && h.checkIn !== trip.startDate) return false;
      return true;
    });
  }, [hotels, trip]);

  const availableCabins = useMemo(() => [...new Set(matchedFlights.map(f => f.cabin))], [matchedFlights]);
  const availableAirlines = useMemo(() => [...new Set(matchedFlights.map(f => f.airline))], [matchedFlights]);
  const availableStars = useMemo(() => [...new Set(matchedHotels.map(h => h.star))].sort((a, b) => b - a), [matchedHotels]);

  const toggleCabin = (cabin: string) => setCabinFilter(prev => prev.includes(cabin) ? prev.filter(c => c !== cabin) : [...prev, cabin]);
  const toggleAirline = (airline: string) => setAirlineFilter(prev => prev.includes(airline) ? prev.filter(a => a !== airline) : [...prev, airline]);
  const toggleStar = (star: number) => setStarFilter(prev => prev.includes(star) ? prev.filter(s => s !== star) : [...prev, star]);

  const sortedFlights = useMemo(() => {
    let list = [...matchedFlights].filter(f => 
      f.price >= priceRange[0] && f.price <= priceRange[1]
    );
    if (cabinFilter.length > 0) {
      list = list.filter(f => cabinFilter.includes(f.cabin));
    }
    if (airlineFilter.length > 0) {
      list = list.filter(f => airlineFilter.includes(f.airline));
    }
    switch (sortBy) {
      case 'price':
        list.sort((a, b) => a.price - b.price);
        break;
      case 'time':
        list.sort((a, b) => a.departTime.localeCompare(b.departTime));
        break;
      case 'rating':
        list.sort((a, b) => b.rating - a.rating);
        break;
      default:
        list.sort((a, b) => {
          const scoreA = (a.isRecommended ? 1000 : 0) + a.rating * 100 - a.price / 10;
          const scoreB = (b.isRecommended ? 1000 : 0) + b.rating * 100 - b.price / 10;
          return scoreB - scoreA;
        });
    }
    return list;
  }, [matchedFlights, sortBy, priceRange, cabinFilter, airlineFilter]);

  const sortedHotels = useMemo(() => {
    let list = [...matchedHotels].filter(h => 
      h.price >= priceRange[0] && h.price <= priceRange[1]
    );
    if (starFilter.length > 0) {
      list = list.filter(h => starFilter.includes(h.star));
    }
    switch (sortBy) {
      case 'price':
        list.sort((a, b) => a.price - b.price);
        break;
      case 'rating':
        list.sort((a, b) => b.rating - a.rating);
        break;
      case 'time':
        break;
      default:
        list.sort((a, b) => {
          const scoreA = (a.isRecommended ? 1000 : 0) + a.rating * 80 - a.price / 20 + (a.freeCancellation ? 100 : 0) + (a.breakfastIncluded ? 50 : 0);
          const scoreB = (b.isRecommended ? 1000 : 0) + b.rating * 80 - b.price / 20 + (b.freeCancellation ? 100 : 0) + (b.breakfastIncluded ? 50 : 0);
          return scoreB - scoreA;
        });
    }
    return list;
  }, [matchedHotels, sortBy, priceRange, starFilter]);

  const handleConfirmBooking = () => {
    if (!id || !selectedFlight || !selectedHotel) return;
    const totalCost = selectedFlight.price * 2 + selectedHotel.price * (trip?.totalDays || 1);
    bookTrip(id, selectedFlight, selectedHotel, totalCost);
    navigate(`/trip/detail/${id}`);
  };

  if (!trip) {
    return <div className="text-center py-20 text-neutral-400">出差申请不存在</div>;
  }

  const totalCost = (selectedFlight?.price || 0) * 2 + (selectedHotel?.price || 0) * trip.totalDays;

  return (
    <div className="animate-fade-in">
      {/* 行程概要 */}
      <div className="gradient-bg rounded-2xl p-6 text-white mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold mb-1">智能推荐</h1>
            <p className="text-white/70 text-sm">{trip.origin} → {trip.destination} · {trip.totalDays}天</p>
          </div>
          <div className="text-right">
            <div className="text-white/70 text-sm">预估预算</div>
            <div className="text-2xl font-bold num-text">{formatCurrency(trip.estimatedCost)}</div>
          </div>
        </div>
        <div className="flex items-center gap-4 mt-4 pt-4 border-t border-white/20">
          <div className="flex items-center gap-2">
            <CalendarDays size={16} />
            <span className="text-sm">{trip.startDate} ~ {trip.endDate}</span>
          </div>
          <StatusBadge status={trip.status} type="trip" />
        </div>
      </div>

      <div className="flex gap-6">
        {/* 左侧筛选 */}
        <div className="w-60 flex-shrink-0">
          <div className="card p-4">
            <div className="flex items-center gap-2 mb-4">
              <Filter size={16} className="text-neutral-500" />
              <span className="font-medium text-neutral-700">筛选</span>
            </div>

            <div className="space-y-5">
              <div>
                <label className="text-sm text-neutral-500 mb-2 block">价格范围</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={priceRange[0]}
                    onChange={e => setPriceRange([Number(e.target.value), priceRange[1]])}
                    className="w-full input-field text-sm py-1.5"
                    placeholder="最低"
                  />
                  <span className="text-neutral-300">-</span>
                  <input
                    type="number"
                    value={priceRange[1]}
                    onChange={e => setPriceRange([priceRange[0], Number(e.target.value)])}
                    className="w-full input-field text-sm py-1.5"
                    placeholder="最高"
                  />
                </div>
              </div>

              {activeTab === 'flight' && (
                <>
                  {availableCabins.length > 0 && (
                    <div>
                      <label className="text-sm text-neutral-500 mb-2 block">舱位</label>
                      <div className="space-y-2">
                        {availableCabins.map(cabin => (
                          <label key={cabin} className="flex items-center gap-2 text-sm text-neutral-600 cursor-pointer">
                            <input type="checkbox" checked={cabinFilter.includes(cabin)} onChange={() => toggleCabin(cabin)} className="rounded text-primary-500" />
                            {cabin}
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                  {availableAirlines.length > 0 && (
                    <div>
                      <label className="text-sm text-neutral-500 mb-2 block">航空公司</label>
                      <div className="space-y-2">
                        {availableAirlines.map(airline => (
                          <label key={airline} className="flex items-center gap-2 text-sm text-neutral-600 cursor-pointer">
                            <input type="checkbox" checked={airlineFilter.includes(airline)} onChange={() => toggleAirline(airline)} className="rounded text-primary-500" />
                            {airline}
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {activeTab === 'hotel' && (
                <>
                  {availableStars.length > 0 && (
                    <div>
                      <label className="text-sm text-neutral-500 mb-2 block">星级</label>
                      <div className="space-y-2">
                        {availableStars.map(star => (
                          <label key={star} className="flex items-center gap-2 text-sm text-neutral-600 cursor-pointer">
                            <input type="checkbox" checked={starFilter.includes(star)} onChange={() => toggleStar(star)} className="rounded text-primary-500" />
                            {getHotelStar(star)}
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                  <div>
                    <label className="text-sm text-neutral-500 mb-2 block">设施</label>
                    <div className="space-y-2">
                      {['免费取消', '含早餐', '免费WiFi'].map(facility => (
                        <label key={facility} className="flex items-center gap-2 text-sm text-neutral-600 cursor-pointer">
                          <input type="checkbox" className="rounded text-primary-500" />
                          {facility}
                        </label>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* 右侧列表 */}
        <div className="flex-1">
          {/* Tab切换 */}
          <div className="card p-1 mb-4 inline-flex">
            <button
              onClick={() => setActiveTab('flight')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'flight'
                  ? 'bg-primary-500 text-white'
                  : 'text-neutral-600 hover:bg-neutral-100'
              }`}
            >
              <Plane size={16} className="inline mr-1.5" />
              机票
            </button>
            <button
              onClick={() => setActiveTab('hotel')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'hotel'
                  ? 'bg-primary-500 text-white'
                  : 'text-neutral-600 hover:bg-neutral-100'
              }`}
            >
              <Hotel size={16} className="inline mr-1.5" />
              酒店
            </button>
          </div>

          {/* 排序 */}
          <div className="flex items-center justify-between mb-4">
            <div className="text-sm text-neutral-500">
              共 {activeTab === 'flight' ? sortedFlights.length : sortedHotels.length} 个{activeTab === 'flight' ? '航班' : '酒店'}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-neutral-500">排序：</span>
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value)}
                className="input-field text-sm py-1.5 w-32"
              >
                <option value="recommend">智能推荐</option>
                <option value="price">价格从低到高</option>
                {activeTab === 'flight' && <option value="time">出发时间</option>}
                <option value="rating">评分优先</option>
              </select>
            </div>
          </div>

          {/* 推荐组合 */}
          {showCombo && activeTab === 'flight' && selectedFlight && selectedHotel && (
            <div className="mb-6 p-4 bg-gradient-to-r from-primary-50 to-success-50 rounded-xl border border-primary-100">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Award size={24} className="text-primary-500" />
                  <div>
                    <div className="font-medium text-neutral-700">最优组合推荐</div>
                    <div className="text-sm text-neutral-500">
                      {selectedFlight.airline} · {selectedHotel.name}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-primary-600 num-text">{formatCurrency(totalCost)}</div>
                  <div className="text-xs text-success-500">比预算省 {formatCurrency(trip.estimatedCost - totalCost)}</div>
                </div>
              </div>
            </div>
          )}

          {/* 列表 */}
          {activeTab === 'flight' && (
            <div className="space-y-4">
              {sortedFlights.map(flight => (
                <div
                  key={flight.id}
                  onClick={() => setSelectedFlight(flight)}
                  className={`card cursor-pointer transition-all ${
                    selectedFlight?.id === flight.id
                      ? 'ring-2 ring-primary-500 border-primary-200'
                      : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-6">
                      {flight.isRecommended && (
                        <div className="bg-primary-50 text-primary-500 text-xs px-2 py-1 rounded-full font-medium">
                          推荐
                        </div>
                      )}
                      <div className="text-center">
                        <div className="text-xl font-bold text-neutral-700 num-text">
                          {formatTime(flight.departTime)}
                        </div>
                        <div className="text-xs text-neutral-400">{flight.departureAirport}</div>
                      </div>
                      <div className="flex flex-col items-center">
                        <div className="text-xs text-neutral-400">{flight.duration}</div>
                        <div className="w-20 h-px bg-neutral-200 my-2 relative">
                          <Plane size={14} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-primary-400 -rotate-90" />
                        </div>
                        <div className="text-xs text-neutral-400">{flight.stops === 0 ? '直飞' : `${flight.stops}次中转`}</div>
                      </div>
                      <div className="text-center">
                        <div className="text-xl font-bold text-neutral-700 num-text">
                          {formatTime(flight.arriveTime)}
                        </div>
                        <div className="text-xs text-neutral-400">{flight.arrivalAirport}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-left">
                        <div className="text-sm text-neutral-600">{flight.airline}</div>
                        <div className="text-sm font-medium text-neutral-700">{flight.flightNo}</div>
                        <div className="flex items-center gap-1 mt-1">
                          <Star size={12} className="text-warning-400 fill-warning-400" />
                          <span className="text-xs text-neutral-500">{flight.rating}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-primary-600 num-text">
                          {formatCurrency(flight.price)}
                        </div>
                        <div className="text-xs text-neutral-400">{flight.cabin}</div>
                        {flight.refundable && (
                          <div className="text-xs text-success-500 mt-1">可退改</div>
                        )}
                      </div>
                      {selectedFlight?.id === flight.id && (
                        <div className="w-8 h-8 rounded-full bg-primary-500 flex items-center justify-center">
                          <Check size={18} className="text-white" />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'hotel' && (
            <div className="grid grid-cols-2 gap-4">
              {sortedHotels.map(hotel => (
                <div
                  key={hotel.id}
                  onClick={() => setSelectedHotel(hotel)}
                  className={`card cursor-pointer transition-all overflow-hidden p-0 ${
                    selectedHotel?.id === hotel.id
                      ? 'ring-2 ring-primary-500'
                      : ''
                  }`}
                >
                  <div className="h-40 bg-neutral-100 relative overflow-hidden">
                    <img
                      src={hotel.image}
                      alt={hotel.name}
                      className="w-full h-full object-cover"
                    />
                    {hotel.isRecommended && (
                      <div className="absolute top-3 left-3 bg-primary-500 text-white text-xs px-2 py-1 rounded-full font-medium">
                        推荐
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="font-medium text-neutral-700 line-clamp-1">{hotel.name}</h3>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-warning-400 text-sm">{getHotelStar(hotel.star)}</span>
                          <span className="text-xs text-neutral-400">{hotel.distanceFromCenter}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 mb-3">
                      <span className="bg-primary-50 text-primary-600 text-xs px-1.5 py-0.5 rounded font-medium">
                        {hotel.rating}分
                      </span>
                      <span className="text-xs text-neutral-400">{hotel.reviewCount}条评价</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-neutral-500 mb-3">
                      {hotel.breakfastIncluded && <span className="bg-neutral-100 px-1.5 py-0.5 rounded">含早</span>}
                      {hotel.freeCancellation && <span className="bg-success-50 text-success-600 px-1.5 py-0.5 rounded">免费取消</span>}
                    </div>
                    <div className="flex items-end justify-between">
                      <div>
                        <span className="text-2xl font-bold text-primary-600 num-text">{formatCurrency(hotel.price)}</span>
                        <span className="text-xs text-neutral-400">/晚</span>
                      </div>
                      {selectedHotel?.id === hotel.id && (
                        <div className="w-6 h-6 rounded-full bg-primary-500 flex items-center justify-center">
                          <Check size={14} className="text-white" />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 底部确认栏 */}
      {(selectedFlight || selectedHotel) && (
        <div className="fixed bottom-0 left-60 right-0 bg-white border-t border-neutral-200 p-4 shadow-lg">
          <div className="max-w-5xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-6">
              {selectedFlight && (
                <div className="text-sm">
                  <span className="text-neutral-400">机票：</span>
                  <span className="font-medium text-neutral-700">{selectedFlight.airline} {selectedFlight.flightNo}</span>
                </div>
              )}
              {selectedHotel && (
                <div className="text-sm">
                  <span className="text-neutral-400">酒店：</span>
                  <span className="font-medium text-neutral-700">{selectedHotel.name}</span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-xs text-neutral-400">预估总价</div>
                <div className="text-xl font-bold text-primary-600 num-text">{formatCurrency(totalCost)}</div>
              </div>
              <button
                onClick={handleConfirmBooking}
                disabled={!selectedFlight || !selectedHotel}
                className="btn-primary px-8 disabled:opacity-40"
              >
                确认预订
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
