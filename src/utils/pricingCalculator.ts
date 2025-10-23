// Dynamic Pricing Calculator for Railway Routes
// Calculates prices based on actual journey distance

export interface Station {
  id: string;
  name: string;
  code: string;
}

export interface RouteSegment {
  id: string;
  from_station_id: string;
  to_station_id: string;
  segment_order: number;
  distance_km: number;
  base_fare: number;
}

export interface BogieFare {
  bogie_type_id: string;
  fare: number;
}

export interface JourneyPrice {
  totalFare: number;
  segments: number;
  distance: number;
  breakdown: Array<{
    from: string;
    to: string;
    fare: number;
    distance: number;
  }>;
}

/**
 * Calculate journey price based on route segments
 * @param routeId - The train route ID
 * @param fromStationId - Starting station ID
 * @param toStationId - Destination station ID
 * @param bogieTypeId - Bogie type ID (General, AC, etc.)
 * @param segments - Array of route segments
 * @param bogieFares - Array of bogie fares for segments
 * @returns JourneyPrice object with total fare and breakdown
 */
export function calculateJourneyPrice(
  routeId: string,
  fromStationId: string,
  toStationId: string,
  bogieTypeId: string,
  segments: RouteSegment[],
  bogieFares: BogieFare[]
): JourneyPrice {
  // Filter segments for the journey
  const journeySegments = segments.filter(segment => 
    segment.from_station_id === fromStationId || 
    segment.to_station_id === toStationId ||
    (segment.segment_order >= getSegmentOrder(segments, fromStationId) &&
     segment.segment_order < getSegmentOrder(segments, toStationId))
  );

  let totalFare = 0;
  let totalDistance = 0;
  const breakdown: Array<{
    from: string;
    to: string;
    fare: number;
    distance: number;
  }> = [];

  // Calculate fare for each segment
  journeySegments.forEach(segment => {
    const bogieFare = bogieFares.find(bf => bf.bogie_type_id === bogieTypeId);
    const segmentFare = bogieFare ? bogieFare.fare : segment.base_fare;
    
    totalFare += segmentFare;
    totalDistance += segment.distance_km;
    
    breakdown.push({
      from: segment.from_station_id,
      to: segment.to_station_id,
      fare: segmentFare,
      distance: segment.distance_km
    });
  });

  return {
    totalFare,
    segments: journeySegments.length,
    distance: totalDistance,
    breakdown
  };
}

/**
 * Get segment order for a station
 */
function getSegmentOrder(segments: RouteSegment[], stationId: string): number {
  const segment = segments.find(s => 
    s.from_station_id === stationId || s.to_station_id === stationId
  );
  return segment ? segment.segment_order : 0;
}

/**
 * Calculate proportional fare based on distance
 * @param fullRouteFare - Full route fare
 * @param fullRouteDistance - Full route distance
 * @param journeyDistance - Actual journey distance
 * @returns Proportional fare
 */
export function calculateProportionalFare(
  fullRouteFare: number,
  fullRouteDistance: number,
  journeyDistance: number
): number {
  if (fullRouteDistance === 0) return 0;
  
  const ratio = journeyDistance / fullRouteDistance;
  return Math.round(fullRouteFare * ratio * 100) / 100; // Round to 2 decimal places
}

/**
 * Get journey stations in order
 * @param routeId - Route ID
 * @param intermediateStops - Array of intermediate station IDs
 * @param fromStationId - Starting station
 * @param toStationId - Ending station
 * @returns Array of station IDs in journey order
 */
export function getJourneyStations(
  routeId: string,
  intermediateStops: string[],
  fromStationId: string,
  toStationId: string
): string[] {
  // This would need to be implemented based on your route structure
  // For now, return a simple array
  return [fromStationId, ...intermediateStops, toStationId];
}
