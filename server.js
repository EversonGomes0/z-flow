/**
 * ==========================================================================
 * Z-FLOW 3.0 · Microsserviço Backend Hidro-Meteorológico & Regras Preditivas
 * Porto de Vila do Conde & Corredor ADA-Porto (Barcarena - Pará)
 * ==========================================================================
 */

const http = require('http');
const https = require('https');
const url = require('url');
const { calculatePressureIndex } = require('./pressure-index');

const PORT = process.env.PORT || 3001;

// Coordenadas Barcarena / Vila do Conde
const BARCARENA_LAT = -1.501;
const BARCARENA_LNG = -48.68;
const PORT_VILA_DO_CONDE_LAT = -1.535;
const PORT_VILA_DO_CONDE_LNG = -48.752;
const LIVE_PRESSURE_INPUT = { queuedVehicles: 156, yardCapacity: 200 };

/**
 * Função utilitária para fazer requisições HTTP/HTTPS assíncronas
 */
function fetchJson(targetUrl, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const request = https.get(targetUrl, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        if (res.statusCode < 200 || res.statusCode >= 300) {
          reject(new Error(`API externa respondeu HTTP ${res.statusCode}.`));
          return;
        }
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(new Error('API externa retornou JSON inválido.'));
        }
      });
    });
    const timeoutId = setTimeout(() => {
      request.destroy(new Error('Tempo limite excedido na API externa.'));
    }, timeoutMs);
    request.setTimeout(timeoutMs, () => {
      request.destroy(new Error('Tempo limite excedido na API externa.'));
    });
    request.on('close', () => clearTimeout(timeoutId));
    request.on('error', reject);
  });
}

/**
 * Modelo Harmônico de Tábua de Marés de Vila do Conde (DHN - Porto 10140)
 * Marés semi-diurnas na Baía de Marajó / Foz do Rio Pará (Período: ~12.42h)
 */
function calculateHarmonicTide(date = new Date()) {
  const timeHours = date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
  
  // Componentes harmônicos médios para Vila do Conde
  // Altura média (Z0) = 2.4m, Amplitude M2 = 1.2m, Amplitude S2 = 0.4m
  const phaseM2 = ((timeHours % 12.42) / 12.42) * 2 * Math.PI - 1.2;
  const height = 2.4 + 1.15 * Math.sin(phaseM2) + 0.35 * Math.sin(2 * phaseM2);
  const heightFormatted = Math.max(0.6, Math.min(4.2, height)).toFixed(2);
  
  // Derivada para saber se está enchendo ou vazando
  const derivative = 1.15 * Math.cos(phaseM2);
  let status = 'Estável';
  let trend = 'steady';
  
  if (derivative > 0.15) {
    status = 'Enchente (Maré Subindo)';
    trend = 'rising';
  } else if (derivative < -0.15) {
    status = 'Vazante (Maré Descendo)';
    trend = 'falling';
  } else if (height > 3.0) {
    status = 'Preamar (Maré Alta)';
    trend = 'high';
  } else {
    status = 'Baixa-mar (Maré Baixa)';
    trend = 'low';
  }

  // Calado máximo admissível no canal de acesso (Base: 10.5m + maré - folga de segurança 0.8m)
  const maxDraft = (10.5 + parseFloat(heightFormatted) - 0.8).toFixed(1);

  return {
    heightMeters: parseFloat(heightFormatted),
    status,
    trend,
    maxDraftMeters: parseFloat(maxDraft),
    referenceStation: 'Porto de Vila do Conde (DHN 10140)',
    bay: 'Baía de Marajó / Rio Pará',
    updatedAt: date.toISOString(),
  };
}

/**
 * Motor de Regras Preditivo: Cruza Clima e Marés com a Operação Logística
 */
function evaluatePredictiveRules(weather, tide, operationalState = {}) {
  const alerts = [];
  let logisticsRisk = 'NORMAL';
  let berthImpact = null;
  let roadImpact = null;
  let craneImpact = null;

  // REGRA 1: Maré Baixa vs. Calado de Navios de Grande Porte
  const requiredShipDraft = 11.8; // Navio Alpha requer 11.8m de calado seguro
  if (tide.maxDraftMeters < requiredShipDraft) {
    const delayHours = 2;
    logisticsRisk = 'CRÍTICO';
    berthImpact = {
      severity: 'CRITICAL',
      rule: 'RESTRIÇÃO_BATIMÉTRICA_MARÉ',
      shipAffected: 'Navio Alpha',
      berth: 'Terminal 2 · ZPE',
      delayHours: delayHours,
      reason: `Calado admissível (${tide.maxDraftMeters}m) inferior ao calado operacional do navio (${requiredShipDraft}m).`,
      suggestedAction: 'Reter fluxo terrestre na Área de Despacho (ADA) e reprogramar janelas para 16:30.',
    };
    alerts.push(berthImpact);
  }

  // REGRA 2: Chuva e Visibilidade nas Rodovias PA-151 e PA-483
  const rainMm = weather.rain || weather.precipitation || 0;
  const visibilityM = weather.visibility || 10000;
  
  if (rainMm >= 25 || visibilityM <= 1500) {
    if (logisticsRisk !== 'CRÍTICO') logisticsRisk = 'ALTO';
    roadImpact = {
      severity: 'HIGH',
      rule: 'CONDIÇÃO_METEOROLÓGICA_RODOVIÁRIA_ADVERSA',
      corridor: 'PA-151 / PA-483 (Corredor 10km)',
      speedReductionPct: 50,
      additionalTransitMinutes: 25,
      reason: `Chuva intensa (${rainMm}mm/h) e visibilidade reduzida (${(visibilityM / 1000).toFixed(1)}km).`,
      suggestedAction: 'Emitir alerta de direção preventiva aos motoristas e estender tolerância das janelas de triagem.',
    };
    alerts.push(roadImpact);
  }

  // REGRA 3: Velocidade do Vento vs. Guindastes Portuários (STS)
  const windSpeedKm = weather.windSpeed || 0;
  if (windSpeedKm >= 45) {
    if (logisticsRisk !== 'CRÍTICO') logisticsRisk = 'ALTO';
    craneImpact = {
      severity: 'WARNING',
      rule: 'VENTO_EXCESSIVO_PORTÊINER_STS',
      area: 'Complexo Portuário de Vila do Conde',
      reason: `Rajadas de vento (${windSpeedKm}km/h) ultrapassam limite operacional de içamento seguro.`,
      suggestedAction: 'Pausar operação de guindastes STS e remanejar carretas para bolsão de espera.',
    };
    alerts.push(craneImpact);
  }

  return {
    logisticsRisk,
    totalAlerts: alerts.length,
    alerts,
    timestamp: new Date().toISOString(),
  };
}

// Criação do Servidor HTTP
async function handleRequest(req, res) {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = url.parse(req.url, true);

  // ROTA: /api/weather-hydro
  if (parsedUrl.pathname === '/api/weather-hydro' && req.method === 'GET') {
    try {
      // Busca dados Open-Meteo reais
      const openMeteoUrl = `https://api.open-meteo.com/v1/forecast?latitude=${BARCARENA_LAT}&longitude=${BARCARENA_LNG}&current=temperature_2m,relative_humidity_2m,precipitation,rain,wind_speed_10m,visibility`;
      let weatherData;

      try {
        const rawWeather = await fetchJson(openMeteoUrl);
        if (!rawWeather?.current || typeof rawWeather.current !== 'object') {
          throw new Error('API externa não retornou o bloco current.');
        }
        weatherData = {
          temperature: rawWeather.current.temperature_2m,
          precipitation: rawWeather.current.precipitation,
          rain: rawWeather.current.rain,
          windSpeed: rawWeather.current.wind_speed_10m,
          visibility: rawWeather.current.visibility,
          humidity: rawWeather.current.relative_humidity_2m,
          source: 'Open-Meteo REST API (Live Barcarena)',
        };
      } catch (error) {
        res.writeHead(503, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: false,
          status: 'DATA_UNAVAILABLE',
          message: 'Dados meteorológicos indisponíveis no momento.',
          detail: error.message,
        }));
        return;
      }

      const tideData = calculateHarmonicTide(new Date());
      const predictiveEvaluation = evaluatePredictiveRules(weatherData, tideData);

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          success: true,
          weather: weatherData,
          tide: tideData,
          predictiveRules: predictiveEvaluation,
        })
      );
    } catch (error) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: false, error: error.message }));
    }
    return;
  }

  // ROTA: /api/pressure-index
  if (parsedUrl.pathname === '/api/pressure-index' && req.method === 'GET') {
    const ipl = calculatePressureIndex(LIVE_PRESSURE_INPUT);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      success: true,
      ipl,
      queuedVehicles: LIVE_PRESSURE_INPUT.queuedVehicles,
      yardCapacity: LIVE_PRESSURE_INPUT.yardCapacity,
      source: 'Fila operacional / capacidade do pátio',
      updatedAt: new Date().toISOString(),
    }));
    return;
  }

  // ROTA PADRÃO / HEALTH CHECK
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(
    JSON.stringify({
      service: 'Z-Flow 3.0 Hydro-Meteorological Microservice',
      status: 'ONLINE',
      endpoints: ['GET /api/weather-hydro', 'GET /api/pressure-index'],
    })
  );
}

const server = http.createServer(handleRequest);

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`[Z-FLOW] Microsserviço Hidro-Meteorológico rodando na porta ${PORT}`);
  });
}

module.exports = {
  handleRequest,
  calculateHarmonicTide,
  evaluatePredictiveRules,
  calculatePressureIndex,
};

