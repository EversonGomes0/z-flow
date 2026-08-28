/**
 * Routing rodoviario baseado em OpenStreetMap/OSRM.
 * Mantem cache por par de pontos e nao mistura modais hidroviarios.
 */
(function attachRoadRoutingService(global) {
  const DEFAULT_BASE_URL = 'https://router.project-osrm.org';
  const baseUrl = (global.ZFLOW_ROUTING_API_URL || DEFAULT_BASE_URL).replace(/\/$/, '');
  const routeCache = new Map();
  const nearestCache = new Map();
  const DEFAULT_TIMEOUT_MS = 10000;
  const DEFAULT_MAX_SNAP_DISTANCE_M = 250;

  function normalizePoint(point, name) {
    if (!point || !Number.isFinite(point.lat) || !Number.isFinite(point.lng)) {
      throw new Error(`${name} deve conter lat e lng numericos.`);
    }
    if (point.lat < -90 || point.lat > 90 || point.lng < -180 || point.lng > 180) {
      throw new Error(`${name} esta fora dos limites geograficos.`);
    }
    return { lat: point.lat, lng: point.lng };
  }

  async function fetchJson(path, timeoutMs = DEFAULT_TIMEOUT_MS) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(`${baseUrl}${path}`, { signal: controller.signal });
      if (!response.ok) throw new Error(`OSRM respondeu HTTP ${response.status}.`);
      const payload = await response.json();
      if (!payload || payload.code !== 'Ok') {
        throw new Error(payload?.message || 'OSRM retornou uma resposta invalida.');
      }
      return payload;
    } catch (error) {
      if (error.name === 'AbortError') throw new Error('Tempo limite excedido ao consultar o OSRM.');
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  function pointKey(point) {
    return `${point.lat.toFixed(6)},${point.lng.toFixed(6)}`;
  }

  async function snapToRoad(point, maxDistanceMeters = DEFAULT_MAX_SNAP_DISTANCE_M) {
    const normalizedPoint = normalizePoint(point, 'point');
    const cacheKey = `${pointKey(normalizedPoint)}:${maxDistanceMeters}`;
    if (nearestCache.has(cacheKey)) return nearestCache.get(cacheKey);

    const promise = fetchJson(
      `/nearest/v1/driving/${normalizedPoint.lng},${normalizedPoint.lat}?number=1`
    ).then((payload) => {
      const waypoint = payload.waypoints?.[0];
      const location = waypoint?.location;
      const distance = waypoint?.distance;
      if (!Array.isArray(location) || location.length < 2 || !Number.isFinite(distance)) {
        throw new Error('OSRM nao encontrou uma rodovia proxima.');
      }
      if (distance > maxDistanceMeters) {
        const error = new Error(`Ponto fora da malha viaria no limite de ${maxDistanceMeters}m.`);
        error.code = 'POINT_OFF_ROAD';
        error.distance = distance;
        throw error;
      }
      return {
        original: normalizedPoint,
        snapped: { lat: location[1], lng: location[0] },
        distanceMeters: distance,
      };
    });
    nearestCache.set(cacheKey, promise);
    try {
      return await promise;
    } catch (error) {
      nearestCache.delete(cacheKey);
      throw error;
    }
  }

  async function calculateRoadRoute(origin, destination, options = {}) {
    const normalizedOrigin = normalizePoint(origin, 'origin');
    const normalizedDestination = normalizePoint(destination, 'destination');
    const maxSnapDistanceMeters = options.maxSnapDistanceMeters || DEFAULT_MAX_SNAP_DISTANCE_M;
    const cacheKey = `${pointKey(normalizedOrigin)}>${pointKey(normalizedDestination)}:${maxSnapDistanceMeters}`;
    if (routeCache.has(cacheKey)) return routeCache.get(cacheKey);

    const promise = Promise.all([
      snapToRoad(normalizedOrigin, maxSnapDistanceMeters),
      snapToRoad(normalizedDestination, maxSnapDistanceMeters),
    ]).then(async ([snappedOrigin, snappedDestination]) => {
      const coordinates = [
        `${snappedOrigin.snapped.lng},${snappedOrigin.snapped.lat}`,
        `${snappedDestination.snapped.lng},${snappedDestination.snapped.lat}`,
      ].join(';');
      const payload = await fetchJson(
        `/route/v1/driving/${coordinates}?overview=full&geometries=geojson&steps=false&alternatives=false`
      );
      const route = payload.routes?.[0];
      if (!route?.geometry?.coordinates?.length) throw new Error('OSRM nao retornou geometria de rota.');
      return {
        geometry: route.geometry,
        coordinates: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
        distanceMeters: route.distance,
        durationSeconds: route.duration,
        snappedOrigin,
        snappedDestination,
      };
    });
    routeCache.set(cacheKey, promise);
    try {
      return await promise;
    } catch (error) {
      routeCache.delete(cacheKey);
      throw error;
    }
  }

  global.ZFlowRoadRouting = {
    calculateRoadRoute,
    snapToRoad,
    clearCache: () => {
      routeCache.clear();
      nearestCache.clear();
    },
  };
})(window);
