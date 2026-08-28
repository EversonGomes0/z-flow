/**
 * ==========================================================================
 * Z-FLOW · Torre de Controle Intermodal · Barcarena
 * Script Principal da Aplicação
 * ==========================================================================
 */

// 1. Configuração do Tailwind CSS
if (typeof tailwind !== 'undefined') {
  tailwind.config = {
    theme: {
      extend: {
        fontFamily: {
          mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
        },
      },
    },
  };
}

// 2. Inicialização dos Ícones Lucide
if (typeof lucide !== 'undefined') {
  lucide.createIcons();
}

// --------------------------------------------------------------------------
// 3. Relógio em Tempo Real (Cabeçalho)
// --------------------------------------------------------------------------
function tick() {
  const now = new Date();
  const timeEl = document.getElementById('clock-time');
  const dateEl = document.getElementById('clock-date');
  if (timeEl) {
    timeEl.textContent = now.toLocaleTimeString('pt-BR', { hour12: false });
  }
  if (dateEl) {
    dateEl.textContent = now.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
}
tick();
setInterval(tick, 1000);

// --------------------------------------------------------------------------
// 4. Alternância entre Visão da Torre e Visão do Motorista
// --------------------------------------------------------------------------
const btnTorre = document.getElementById('btn-torre');
const btnMotorista = document.getElementById('btn-motorista');
const viewTorre = document.getElementById('view-torre');
const viewMotorista = document.getElementById('view-motorista');
const mobileNav = document.getElementById('mobile-nav');

function showTorre() {
  if (viewTorre) viewTorre.classList.remove('hidden');
  if (viewMotorista) {
    viewMotorista.classList.add('hidden');
    viewMotorista.classList.remove('flex');
  }
  if (mobileNav) mobileNav.classList.remove('hidden');
  if (btnTorre) {
    btnTorre.classList.add('bg-emerald-400', 'text-slate-950', 'shadow', 'shadow-emerald-500/30');
    btnTorre.classList.remove('text-slate-400');
  }
  if (btnMotorista) {
    btnMotorista.classList.remove('bg-emerald-400', 'text-slate-950', 'shadow', 'shadow-emerald-500/30');
    btnMotorista.classList.add('text-slate-400');
  }
  if (typeof refreshMapIfVisible === 'function') refreshMapIfVisible();
}

function showMotorista() {
  if (viewMotorista) {
    viewMotorista.classList.remove('hidden');
    viewMotorista.classList.add('flex');
  }
  if (viewTorre) viewTorre.classList.add('hidden');
  if (mobileNav) mobileNav.classList.add('hidden');
  if (btnMotorista) {
    btnMotorista.classList.add('bg-emerald-400', 'text-slate-950', 'shadow', 'shadow-emerald-500/30');
    btnMotorista.classList.remove('text-slate-400');
  }
  if (btnTorre) {
    btnTorre.classList.remove('bg-emerald-400', 'text-slate-950', 'shadow', 'shadow-emerald-500/30');
    btnTorre.classList.add('text-slate-400');
  }
}

if (btnTorre) btnTorre.addEventListener('click', showTorre);
if (btnMotorista) btnMotorista.addEventListener('click', showMotorista);

// --------------------------------------------------------------------------
// 5. Navegação das Seções da Torre (Sidebar Desktop e Abas Mobile)
// --------------------------------------------------------------------------
const navItems = document.querySelectorAll('.nav-item');
const mNavItems = document.querySelectorAll('.m-nav-item');
const sections = document.querySelectorAll('.tower-section');

function goToSection(name) {
  sections.forEach((s) => s.classList.toggle('active', s.id === 'section-' + name));
  navItems.forEach((btn) => btn.classList.toggle('active', btn.dataset.section === name));
  mNavItems.forEach((btn) => {
    const active = btn.dataset.section === name;
    btn.classList.toggle('active', active);
    btn.classList.toggle('bg-emerald-400/10', active);
    btn.classList.toggle('text-emerald-300', active);
    btn.classList.toggle('ring-1', active);
    btn.classList.toggle('ring-inset', active);
    btn.classList.toggle('ring-emerald-400/20', active);
    btn.classList.toggle('text-slate-400', !active);
  });
  if (name === 'overview' && typeof refreshMapIfVisible === 'function') refreshMapIfVisible();
}

navItems.forEach((btn) => btn.addEventListener('click', () => goToSection(btn.dataset.section)));
mNavItems.forEach((btn) => btn.addEventListener('click', () => goToSection(btn.dataset.section)));

// --------------------------------------------------------------------------
// 6. Navegação Inferior da Visão do Motorista
// --------------------------------------------------------------------------
const driverTabs = document.querySelectorAll('.driver-tab');
const driverPanels = document.querySelectorAll('.driver-panel');

function goToDriverTab(name) {
  driverPanels.forEach((p) => p.classList.toggle('hidden', p.id !== 'driver-' + name));
  driverTabs.forEach((btn) => {
    const active = btn.dataset.driver === name;
    btn.classList.toggle('active', active);
    const bar = btn.querySelector('.driver-tab-bar');
    if (bar) bar.style.opacity = active ? '1' : '0';
  });
}

driverTabs.forEach((btn) => btn.addEventListener('click', () => goToDriverTab(btn.dataset.driver)));

// --------------------------------------------------------------------------
// 7. Configuração e Controle do Mapa Leaflet
// --------------------------------------------------------------------------
const BARCARENA_CENTER = [-1.501, -48.68];

// HUB PORTO ZPE
const ZPE_PORT = {
  id: 'zpe-porto',
  name: 'ZPE Barcarena',
  type: 'zpe',
  lat: -1.535,
  lng: -48.752,
  sub: 'Complexo Portuário de Vila do Conde',
};

// ADA (Área de Despacho Aduaneiro)
const ADA_PORT = {
  id: 'ada-zpe',
  name: 'Área de Despacho (ADA)',
  type: 'ada',
  lat: -1.565,
  lng: -48.68,
  sub: 'Entrada Oficial da ZPE Barcarena',
};

// Pátios e ADA
const YARDS = [
  {
    id: 'patio-norte',
    name: 'Pátio PA-151',
    type: 'yard',
    lat: -1.526,
    lng: -48.721,
    sub: 'Acesso logístico próximo à ZPE',
  },
  ADA_PORT, // Pino e rota para a ADA
];

// Caminhões monitorados
const TRUCKS = [
  {
    id: 'qwe-1234',
    plate: 'QWE-1234',
    driver: 'Carlos',
    lat: -1.55,
    lng: -48.71,
    dest: 'zpe-porto',
    destLabel: 'Vila do Conde',
    eta: 'No corredor (10km)',
    status: 'Fast-Pass',
    cond: 'on-time',
    sync: 'Aurora Star',
  },
  {
    id: 'trk-9081',
    plate: 'TRK-9081',
    driver: 'Fábio',
    lat: -1.575,
    lng: -48.65,
    dest: 'ada-zpe',
    destLabel: 'ADA (Despacho)',
    eta: 'Chegando',
    status: 'Aguardando Liberação',
    cond: 'waiting',
    sync: 'Barcaça X',
  },
];

// Embarcações fluviais e marítimas
const SHIPS = [
  {
    id: 'aurora-star',
    name: 'Aurora Star',
    type: 'Cargueiro',
    lat: -1.45,
    lng: -48.73,
    eta: 'No porto',
    status: 'Operação Normal',
    cond: 'on-time',
  },
  {
    id: 'navio-alpha',
    name: 'Navio Alpha',
    type: 'Cargueiro',
    lat: -1.515,
    lng: -48.775,
    eta: 'Atrasado (+2h)',
    status: 'Fundeado',
    cond: 'delayed',
  },
];

// Condições operacionais associadas à geometria retornada pelo OSRM.
const ROAD_CONDITIONS = [
  {
    id: 'pa-151',
    name: 'PA-151',
    status: 'critical',
    averageSpeed: 32,
    delayMinutes: 25,
    incident: 'Fluxo reduzido no acesso ao Pátio Norte',
    lastUpdate: '5 min atrás',
    source: 'OSM / OSRM',
    confidence: 82,
    affectedTruckIds: ['qwe-1234', 'trk-9081'],
    origin: ADA_PORT,
    destination: YARDS[0],
  },
  {
    id: 'pa-481',
    name: 'PA-481',
    status: 'attention',
    averageSpeed: 46,
    delayMinutes: 8,
    incident: 'Fluxo elevado',
    lastUpdate: '5 min atrás',
    source: 'OSM / OSRM',
    confidence: 78,
    affectedTruckIds: ['trk-9081'],
    origin: YARDS[0],
    destination: { lat: -1.498, lng: -48.662 },
    maxSnapDistanceMeters: 900,
  },
  {
    id: 'pa-483',
    name: 'PA-483',
    status: 'normal',
    averageSpeed: 60,
    delayMinutes: 0,
    incident: null,
    lastUpdate: '5 min atrás',
    source: 'OSM / OSRM',
    confidence: 80,
    affectedTruckIds: [],
    origin: { lat: -1.498, lng: -48.662 },
    destination: ZPE_PORT,
    maxSnapDistanceMeters: 900,
  },
];

function getRoadConditions() {
  return ROAD_CONDITIONS;
}

function updateMapRouteStatus(message, state = '') {
  const statusEl = document.getElementById('map-route-status');
  if (!statusEl) return;
  statusEl.textContent = message;
  statusEl.className = `map-route-status ${state}`;
}

function drawRoadCondition(road, coordinates) {
  const meta = ROAD_STATUS_META[road.status];
  const line = L.polyline(coordinates, {
    color: meta.color,
    weight: 3,
    dashArray: meta.dashArray,
    opacity: 0.9,
    className: `road-condition-line ${road.status}`,
  }).addTo(zflowMap);
  line.bindTooltip(`${road.name} · ${meta.label} · +${road.delayMinutes} min`, { sticky: true, className: 'road-tooltip' });
  line.on('click', () => {
    showRoadDetailPanel(road);
    zflowMap.fitBounds(line.getBounds(), { padding: [70, 70], maxZoom: 13 });
  });
  roadConditionLines.push({ road, line });
  return line;
}

async function loadRoadConditionRoutes() {
  updateMapRouteStatus('Calculando rotas rodoviárias...', 'loading');
  const results = await Promise.allSettled(getRoadConditions().map(async (road) => {
    const route = await ZFlowRoadRouting.calculateRoadRoute(road.origin, road.destination, {
      maxSnapDistanceMeters: road.maxSnapDistanceMeters,
    });
    drawRoadCondition(road, route.coordinates);
  }));
  const failures = results.filter((result) => result.status === 'rejected');
  if (failures.length) {
    console.warn('[Z-Flow Map] Algumas rodovias não puderam ser calculadas:', failures.map((result) => result.reason));
    updateMapRouteStatus(`${failures.length} rota(s) indisponível(is) no momento.`, 'error');
  } else {
    updateMapRouteStatus('Rotas alinhadas à malha viária OSM.', 'ready');
  }
  updateRoadFilters();
}

let zflowMap = null;
let currentTileLayer = null;
let yardMarkers = [];
let truckMarkers = [];
let shipMarkers = [];
let routeLines = [];
let roadConditionLines = [];

const ROAD_STATUS_META = {
  normal: { label: 'Normal', color: '#3fc47b', dashArray: null, weight: 4 },
  attention: { label: 'Atenção', color: '#fbbf24', dashArray: '10 7', weight: 5 },
  critical: { label: 'Crítica', color: '#f0646f', dashArray: '3 6', weight: 7 },
};

function makePinIcon(kind, label, withPing, cond = '') {
  const pingHtml = withPing ? '<span class="zflow-ping"></span>' : '';
  const dotContent = kind === 'zpe' ? 'Porto' : kind === 'ada' ? 'ADA' : '';
  const html = `<div class="zflow-pin ${kind} ${cond}"><span style="position:relative;display:inline-flex;">${pingHtml}<span class="zflow-pin-dot">${dotContent}</span></span><span class="zflow-pin-label">${label}</span></div>`;
  const size = kind === 'zpe' || kind === 'ada' ? [26, 42] : [14, 30];
  return L.divIcon({ className: '', html, iconSize: size, iconAnchor: [size[0] / 2, size[0] / 2] });
}

function findYard(id) {
  return id === ZPE_PORT.id ? ZPE_PORT : id === ADA_PORT.id ? ADA_PORT : YARDS.find((y) => y.id === id);
}

async function loadTruckRoute(truck, destination) {
  try {
    const route = await ZFlowRoadRouting.calculateRoadRoute(
      { lat: truck.lat, lng: truck.lng },
      destination
    );
    const line = L.polyline(route.coordinates, {
      color: '#42d9e8', weight: 3, dashArray: '4 6', opacity: 0.7,
    }).addTo(zflowMap);
    routeLines.push(line);
    const layerRoutes = document.getElementById('layer-routes');
    if (layerRoutes && !layerRoutes.checked) zflowMap.removeLayer(line);
  } catch (error) {
    console.warn(`[Z-Flow Map] Rota de ${truck.plate} indisponível:`, error);
    updateMapRouteStatus(`Rota de ${truck.plate} indisponível.`, 'error');
  }
}

const TILE_STYLES = {
  dark: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
  color: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
};

function switchMapStyle(style) {
  if (!zflowMap || !currentTileLayer) return;
  currentTileLayer.setUrl(TILE_STYLES[style]);
  const darkBtn = document.getElementById('style-dark');
  const colorBtn = document.getElementById('style-color');
  if (darkBtn) darkBtn.classList.toggle('active', style === 'dark');
  if (colorBtn) colorBtn.classList.toggle('active', style === 'color');
}

function showDetailPanel(title, sub, extraLines) {
  const panel = document.getElementById('map-detail-panel');
  if (!panel) return;
  panel.classList.remove('road-critical');
  const titleEl = document.getElementById('map-detail-title');
  const subEl = document.getElementById('map-detail-sub');
  const extraEl = document.getElementById('map-detail-extra');

  if (titleEl) titleEl.textContent = title;
  if (subEl) subEl.textContent = sub;
  if (extraEl) {
    extraEl.innerHTML = extraLines
      .map((l) => {
        if (l[0] === 'Embarcação') {
          return `<div class="flex justify-between mt-1 pt-1 border-t border-slate-700/50"><span class="text-blue-400 font-semibold">${l[0]}</span><span class="font-mono text-blue-300 font-bold">${l[1]}</span></div>`;
        }
        return `<div class="flex justify-between"><span class="text-slate-500">${l[0]}</span><span class="font-mono">${l[1]}</span></div>`;
      })
      .join('');
  }
  panel.classList.add('open');
}

function hideDetailPanel() {
  const panel = document.getElementById('map-detail-panel');
  if (panel) panel.classList.remove('open');
}

function showRoadDetailPanel(road) {
  const panel = document.getElementById('map-detail-panel');
  const titleEl = document.getElementById('map-detail-title');
  const subEl = document.getElementById('map-detail-sub');
  const extraEl = document.getElementById('map-detail-extra');
  if (!panel || !titleEl || !subEl || !extraEl) return;

  const meta = ROAD_STATUS_META[road.status];
  const impacted = road.affectedTruckIds
    .map((id) => TRUCKS.find((truck) => truck.id === id)?.plate)
    .filter(Boolean);
  panel.classList.toggle('road-critical', road.status === 'critical');
  titleEl.textContent = road.name;
  subEl.textContent = 'Condição da rodovia · ' + road.source;
  extraEl.innerHTML = `
    <div class="road-detail-status"><i class="legend-status ${road.status}"></i>${meta.label} · +${road.delayMinutes} min</div>
    <div class="flex justify-between"><span class="text-slate-500">Fluxo</span><span>${road.incident || 'Fluidez normal'}</span></div>
    <div class="flex justify-between"><span class="text-slate-500">Velocidade média</span><span class="font-mono">${road.averageSpeed} km/h</span></div>
    <div class="flex justify-between"><span class="text-slate-500">Veículos impactados</span><span class="font-mono">${impacted.length}</span></div>
    <div class="flex justify-between"><span class="text-slate-500">Atualização</span><span>${road.lastUpdate}</span></div>
    <div class="flex justify-between"><span class="text-slate-500">Confiabilidade</span><span class="font-mono">${road.confidence}%</span></div>
    ${impacted.length ? `<div class="mt-2 border-t border-slate-700/50 pt-2 text-[10px] text-slate-400">${impacted.join(' · ')}</div>` : ''}
    ${road.status === 'critical' ? '<button id="btn-road-alternative" class="road-detail-action">Considerar rota alternativa</button>' : ''}
  `;
  panel.classList.add('open');
  const alternativeBtn = document.getElementById('btn-road-alternative');
  if (alternativeBtn) alternativeBtn.addEventListener('click', openImpactModal);
}

function updateRoadFilters() {
  const enabledStatuses = new Set(
    [...document.querySelectorAll('.road-status-filter:checked')].map((input) => input.dataset.status)
  );
  roadConditionLines.forEach(({ road, line }) => {
    const visible = enabledStatuses.has(road.status);
    if (visible) zflowMap.addLayer(line);
    else zflowMap.removeLayer(line);
  });
}

function initZflowMap() {
  const mapElement = document.getElementById('leaflet-map');
  if (zflowMap || !mapElement) return;

  zflowMap = L.map('leaflet-map', { zoomControl: false, attributionControl: true }).setView(BARCARENA_CENTER, 12);

  const allPoints = [ZPE_PORT, ...YARDS, ...TRUCKS, ...SHIPS].map((p) => [p.lat, p.lng]);
  zflowMap.fitBounds(L.latLngBounds(allPoints), { padding: [40, 40] });

  currentTileLayer = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    subdomains: 'abcd',
    maxZoom: 19,
  }).addTo(zflowMap);

  // Rotas das rodovias sao carregadas somente com geometria retornada pelo routing.
  loadRoadConditionRoutes();

  // Marcador ZPE Hub Porto
  const zpeMarker = L.marker([ZPE_PORT.lat, ZPE_PORT.lng], {
    icon: makePinIcon('zpe', ZPE_PORT.name, false),
  }).addTo(zflowMap);
  zpeMarker.on('click', () =>
    showDetailPanel(ZPE_PORT.name, ZPE_PORT.sub, [['Tipo', 'ZPE · Zona de Processamento']])
  );
  yardMarkers.push(zpeMarker);

  // Marcadores de Pátios e ADA
  YARDS.forEach((y) => {
    const marker = L.marker([y.lat, y.lng], {
      icon: makePinIcon(y.type, y.name, y.type === 'ada'),
    }).addTo(zflowMap);
    marker.on('click', () => showDetailPanel(y.name, y.sub, [['Tipo', 'Pátio Aduaneiro / Logístico']]));
    yardMarkers.push(marker);
  });

  // Marcadores e rotas de caminhões
  TRUCKS.forEach((t) => {
    const dest = findYard(t.dest);
    if (dest) loadTruckRoute(t, dest);
    const marker = L.marker([t.lat, t.lng], {
      icon: makePinIcon('truck', t.plate, true, t.cond),
    }).addTo(zflowMap);
    marker.on('click', () => {
      document.querySelectorAll('.zflow-pin.selected').forEach((pin) => pin.classList.remove('selected'));
      marker.getElement()?.querySelector('.zflow-pin')?.classList.add('selected');
      showDetailPanel(t.plate, t.driver, [
        ['Destino', t.destLabel],
        ['Embarcação', t.sync],
        ['ETA', t.eta],
        ['Janela', t.id === 'qwe-1234' ? '14:30–14:50' : 'A definir'],
        ['Status', t.status],
      ]);
    });
    truckMarkers.push(marker);
  });

  // Marcadores de embarcações
  SHIPS.forEach((s) => {
    const marker = L.marker([s.lat, s.lng], {
      icon: makePinIcon('ship', s.name, s.cond === 'delayed', s.cond),
    }).addTo(zflowMap);
    marker.on('click', () => {
      showDetailPanel(s.name, s.type, [
        ['Status', s.status],
        ['Previsão', s.eta],
      ]);
    });
    shipMarkers.push(marker);
  });

  // Event Listeners do Mapa
  const closeBtn = document.getElementById('map-detail-close');
  if (closeBtn) closeBtn.addEventListener('click', hideDetailPanel);

  const darkBtn = document.getElementById('style-dark');
  if (darkBtn) darkBtn.addEventListener('click', () => switchMapStyle('dark'));

  const colorBtn = document.getElementById('style-color');
  if (colorBtn) colorBtn.addEventListener('click', () => switchMapStyle('color'));

  const layerTrucks = document.getElementById('layer-trucks');
  if (layerTrucks) {
    layerTrucks.addEventListener('change', (e) => {
      truckMarkers.forEach((m) => (e.target.checked ? zflowMap.addLayer(m) : zflowMap.removeLayer(m)));
    });
  }

  const layerShips = document.getElementById('layer-ships');
  if (layerShips) {
    layerShips.addEventListener('change', (e) => {
      shipMarkers.forEach((m) => (e.target.checked ? zflowMap.addLayer(m) : zflowMap.removeLayer(m)));
    });
  }

  const layerYards = document.getElementById('layer-yards');
  if (layerYards) {
    layerYards.addEventListener('change', (e) => {
      yardMarkers.forEach((m) => (e.target.checked ? zflowMap.addLayer(m) : zflowMap.removeLayer(m)));
    });
  }

  const layerRoutes = document.getElementById('layer-routes');
  if (layerRoutes) {
    layerRoutes.addEventListener('change', (e) => {
      routeLines.forEach((l) => (e.target.checked ? zflowMap.addLayer(l) : zflowMap.removeLayer(l)));
    });
  }

  const layerRoads = document.getElementById('layer-roads');
  if (layerRoads) {
    layerRoads.addEventListener('change', (e) => {
      roadConditionLines.forEach(({ line }) => (e.target.checked ? zflowMap.addLayer(line) : zflowMap.removeLayer(line)));
    });
  }

  document.querySelectorAll('.road-status-filter').forEach((filter) => filter.addEventListener('change', updateRoadFilters));
}

function refreshMapIfVisible() {
  const section = document.getElementById('section-overview');
  const viewTorreEl = document.getElementById('view-torre');
  if (section && section.classList.contains('active') && viewTorreEl && !viewTorreEl.classList.contains('hidden')) {
    if (!zflowMap) initZflowMap();
    setTimeout(() => zflowMap && zflowMap.invalidateSize(), 150);
  }
}

// Inicializar na carga da página
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    if (typeof lucide !== 'undefined') lucide.createIcons();
    refreshMapIfVisible();
    initImpactEngine();
  });
} else {
  refreshMapIfVisible();
  initImpactEngine();
}

/**
 * ==========================================================================
 * Z-FLOW 3.0 · CAMADA DE APOIO À DECISÃO OPERACIONAL
 * MOTOR DETERMINÍSTICO (IMPACT ENGINE, DECISION SIMULATION, REPLAY & PASSPORT)
 * ==========================================================================
 */

// --------------------------------------------------------------------------
// 8. Estado Operacional Determinístico da Aplicação
// --------------------------------------------------------------------------
const ZFlowState = {
  // Evento operacional ativo
  activeEvent: {
    id: 'evt-navio-alpha',
    title: 'Atraso de Atracação por Maré Baixa',
    ship: 'Navio Alpha',
    terminal: 'Terminal 2 · ZPE',
    delayHours: 2,
    originalETA: '14:30',
    newETA: '16:30',
    cause: 'Restrição batimétrica de maré no canal de acesso',
  },

  // Dados dos Pátios
  yards: {
    norte: { name: 'Pátio Norte', capacity: 200, occupied: 184, waitMin: 38 },
    sul: { name: 'Pátio Sul', capacity: 150, occupied: 117, waitMin: 21 },
    central: { name: 'Pátio Central', capacity: 150, occupied: 81, waitMin: 9 },
  },

  // Caminhões monitorados na contingência
  contingency: {
    totalRoadTrucks: 142,
    affectedTrucks: 43,
    affectedWindows: 3,
    impactedYardsCount: 2,
  },

  // Alternativa operacional selecionada (Padrão: C - Recomendada)
  selectedDecision: 'C',
  appliedDecision: null,

  // Replay histórico
  replay: {
    currentStep: 5,
    steps: [
      {
        step: 1,
        time: '10:00',
        title: 'OPERAÇÃO NORMAL',
        badge: 'Estável',
        badgeClass: 'bg-emerald-500/20 text-emerald-300',
        desc: 'Fluxo intermodal no Corredor 10km operando dentro dos parâmetros ideais. Tempo médio de triagem de 12 minutos.',
        ipl: 22,
        queue: 12,
        waitMin: 14,
        patioNortePct: 62,
      },
      {
        step: 2,
        time: '10:15',
        title: 'ATRASO DETECTADO',
        badge: 'Alerta Maré',
        badgeClass: 'bg-amber-500/20 text-amber-300',
        desc: 'Capitania dos Portos sinaliza janela de maré desfavorável para o Navio Alpha. Atracação adiada de 14:30 para 16:30.',
        ipl: 46,
        queue: 21,
        waitMin: 28,
        patioNortePct: 74,
      },
      {
        step: 3,
        time: '10:30',
        title: 'DIVERGÊNCIA DE JANELAS',
        badge: '43 Caminhões',
        badgeClass: 'bg-rose-500/20 text-rose-300',
        desc: '43 carretas com contêineres ZPE já despachadas entram no corredor da PA-151 com previsão de chegada anterior à atracação.',
        ipl: 64,
        queue: 38,
        waitMin: 45,
        patioNortePct: 84,
      },
      {
        step: 4,
        time: '10:45',
        title: 'SOBRECARGA DO PÁTIO',
        badge: 'Pátio em 92%',
        badgeClass: 'bg-rose-500/20 text-rose-300',
        desc: 'Pátio Norte absorve o primeiro bolsão de retenção, atingindo 184/200 vagas ocupadas (92%). Fila começa a transbordar na rodovia.',
        ipl: 72,
        queue: 48,
        waitMin: 58,
        patioNortePct: 92,
      },
      {
        step: 5,
        time: '11:00',
        title: 'PONTO CRÍTICO',
        badge: 'Risco Iminente',
        badgeClass: 'bg-rose-500/20 text-rose-300',
        desc: 'Sem intervenção, o Pátio Norte atingirá 100% de capacidade em 38 minutos, com fila de 57 carretas na rodovia PA-151.',
        ipl: 78,
        queue: 57,
        waitMin: 68,
        patioNortePct: 96,
      },
    ],
  },

  // Dados do Motorista Carlos Silva (Passaporte)
  driver: {
    plate: 'QWE-1234',
    name: 'Carlos Silva',
    destination: 'Terminal 2 · ZPE',
    originalWindow: '14:30 – 14:50',
    currentWindow: '14:30 – 14:50',
    docStatus: 'Regular (DAC / ZPE OK)',
    windowStatus: 'Confirmada',
    routeStatus: 'Recomendada (PA-151/483)',
    generalStatus: 'PRONTO PARA OPERAÇÃO',
  },
};

// --------------------------------------------------------------------------
// 9. Estado operacional e integração do IPL
// --------------------------------------------------------------------------

/**
 * Calcula o Índice de Pressão Logística (IPL: 0 a 100)
 * @param {Object} state - Estado operacional
 * @returns {number} Valor de 0 a 100
 */
/**
 * Calcula o Impacto do Evento no Corredor Terrestre
 * @param {Object} event - Evento ocorrido
 * @param {Object} operationalState - Estado operacional
 * @returns {Object} Dados determinísticos de impacto
 */
function calculateImpact(event, operationalState) {
  const delay = event.delayHours || 2;
  const affectedTrucks = 43;
  const affectedWindows = Math.ceil(delay * 1.5);
  const currentOccupancy = Math.round((operationalState.yards.norte.occupied / operationalState.yards.norte.capacity) * 100);
  const projectedOccupancy = Math.min(99, currentOccupancy + Math.round(delay * 2));
  const estimatedWaitTime = Math.round(operationalState.yards.norte.waitMin + delay * 15);

  let riskLevel = 'ALTO';
  if (projectedOccupancy >= 95 || estimatedWaitTime >= 60) {
    riskLevel = 'CRÍTICO';
  } else if (projectedOccupancy >= 80) {
    riskLevel = 'ALTO';
  } else {
    riskLevel = 'MODERADO';
  }

  return {
    trucksAffected: affectedTrucks,
    windowsAffected: affectedWindows,
    yardsImpacted: 2,
    currentOccupancy,
    projectedOccupancy,
    estimatedWaitTime,
    riskLevel,
  };
}

/**
 * Simula os resultados para cada alternativa de decisão
 * @param {Object} state - Estado operacional
 * @param {string} action - 'A', 'B' ou 'C'
 * @returns {Object} Métricas resultantes do cenário
 */
function simulateScenario(state, action) {
  switch (action) {
    case 'A': // Manter Programação
      return {
        queue: 57,
        waitMin: 68,
        patioPct: 96,
        risk: 'Crítico',
        summary: 'Inação provoca sobrecarga no Pátio Norte e fila estendida na PA-151.',
      };
    case 'B': // Reprogramar Janelas
      return {
        queue: 29,
        waitMin: 41,
        patioPct: 82,
        risk: 'Alto',
        summary: 'Ajuste de horário sincroniza descarga, mas mantém gargalo na triagem inicial.',
      };
    case 'C': // Reprogramar + Redistribuir ADA (Recomendada)
    default:
      return {
        queue: 18,
        waitMin: 25,
        patioPct: 71,
        risk: 'Moderado',
        summary: 'Redistribuição de 25 carretas para a ADA alivia o Pátio Norte e garante fluidez.',
        recommended: true,
      };
  }
}

// --------------------------------------------------------------------------
// 10. Renderização da Interface de Decisão (Impact Engine & Modais)
// --------------------------------------------------------------------------

/**
 * Abre o Modal do Z-Flow Impact Engine
 */
function openImpactModal() {
  const modal = document.getElementById('modal-impact-engine');
  if (modal) {
    modal.classList.remove('hidden');
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }
}

/**
 * Fecha o Modal do Z-Flow Impact Engine
 */
function closeImpactModal() {
  const modal = document.getElementById('modal-impact-engine');
  if (modal) modal.classList.add('hidden');
}

/**
 * Abre o Modal do Replay Operacional
 */
function openReplayModal() {
  const modal = document.getElementById('modal-operational-replay');
  if (modal) {
    modal.classList.remove('hidden');
    renderOperationalReplay(ZFlowState.replay.currentStep);
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }
}

/**
 * Fecha o Modal do Replay Operacional
 */
function closeReplayModal() {
  const modal = document.getElementById('modal-operational-replay');
  if (modal) modal.classList.add('hidden');
}

/**
 * Exibe notificação Toast elegante
 * @param {string} message - Mensagem
 * @param {string} iconName - Ícone Lucide
 */
function showZFlowToast(message, iconName = 'check-circle-2') {
  const container = document.getElementById('zflow-toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'zflow-toast';
  toast.innerHTML = `
    <i data-lucide="${iconName}" class="h-5 w-5 text-emerald-400 shrink-0"></i>
    <span class="text-xs font-semibold text-slate-100">${message}</span>
  `;
  container.appendChild(toast);
  if (typeof lucide !== 'undefined') lucide.createIcons();

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

/**
 * Renderiza o passo selecionado no Replay Operacional
 * @param {number} stepIndex - Número do passo (1 a 5)
 */
function renderOperationalReplay(stepIndex) {
  ZFlowState.replay.currentStep = stepIndex;
  const stepData = ZFlowState.replay.steps.find((s) => s.step === stepIndex) || ZFlowState.replay.steps[4];

  // Atualizar botões da timeline
  const stepButtons = document.querySelectorAll('#replay-timeline-buttons .replay-step');
  stepButtons.forEach((btn) => {
    const s = parseInt(btn.dataset.step, 10);
    btn.classList.toggle('active', s === stepIndex);
    btn.classList.toggle('past', s < stepIndex);
    btn.classList.toggle('border-blue-500', s === stepIndex);
    btn.classList.toggle('bg-blue-500/10', s === stepIndex);
  });

  // Atualizar textos informativos
  const stepNumberEl = document.getElementById('replay-step-number');
  const stepTimeEl = document.getElementById('replay-step-time');
  const stepBadgeEl = document.getElementById('replay-step-badge');
  const stepDescEl = document.getElementById('replay-step-desc');

  if (stepNumberEl) stepNumberEl.textContent = stepIndex;
  if (stepTimeEl) stepTimeEl.textContent = `${stepData.time} — ${stepData.title}`;
  if (stepBadgeEl) {
    stepBadgeEl.textContent = stepData.badge;
    stepBadgeEl.className = `rounded px-2 py-0.5 text-[10px] font-bold ${stepData.badgeClass}`;
  }
  if (stepDescEl) stepDescEl.textContent = stepData.desc;

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

/**
 * Renderiza o Passaporte Operacional do Motorista na visão motorista
 * @param {Object} driverState - Estado dos dados do motorista
 */
function renderOperationalPassport(driverState) {
  const statusEl = document.getElementById('driver-passport-status');
  const statusCardEl = document.querySelector('.driver-status-card');
  const commandCardEl = document.getElementById('driver-command-card');
  const commandActionEl = document.querySelector('.driver-command-action');
  const janelaEl = document.getElementById('driver-passport-janela');
  const janelaStatusEl = document.getElementById('driver-passport-janela-status');
  const rotaStatusEl = document.getElementById('driver-passport-rota-status');
  const cardJanelaTimeEl = document.getElementById('driver-card-janela-time');
  const cardSyncTextEl = document.getElementById('driver-card-sync-text');
  const roteamentoTextEl = document.getElementById('driver-roteamento-text');

  const isHoldingAtAda = driverState.routeStatus.includes('ADA');
  if (statusEl) {
    statusEl.textContent = isHoldingAtAda ? 'Aguardando na ADA' : 'Liberado para deslocamento';
  }
  if (statusCardEl) statusCardEl.classList.toggle('is-go', !isHoldingAtAda);
  if (commandCardEl) commandCardEl.classList.toggle('is-go', !isHoldingAtAda);
  if (commandActionEl) {
    commandActionEl.innerHTML = isHoldingAtAda
      ? '<i data-lucide="map-pin" class="h-4 w-4"></i> Aguardar na ADA'
      : '<i data-lucide="navigation" class="h-4 w-4"></i> Iniciar deslocamento';
  }

  if (janelaEl) janelaEl.textContent = driverState.currentWindow;
  if (janelaStatusEl) {
    janelaStatusEl.textContent = driverState.windowStatus;
    if (driverState.windowStatus.includes('Reprogramada')) {
      janelaStatusEl.className = 'rounded bg-amber-100 px-1.5 py-0.5 font-bold text-amber-800';
    } else {
      janelaStatusEl.className = 'rounded bg-blue-50 px-1.5 py-0.5 font-medium text-blue-700';
    }
  }
  if (rotaStatusEl) rotaStatusEl.textContent = driverState.routeStatus;
  if (cardJanelaTimeEl) cardJanelaTimeEl.textContent = driverState.currentWindow.split('–')[0].trim();
  if (cardSyncTextEl) {
    cardSyncTextEl.innerHTML = `<span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span> Sincronizado com Navio Alpha · Reprogramação Ativa`;
  }
  if (roteamentoTextEl && isHoldingAtAda) {
    roteamentoTextEl.innerHTML = `Instrução da Torre: <span class="font-bold text-amber-950">Aguarde na Área de Despacho (ADA)</span> para retenção regulada até a liberação do berço às 16:30.`;
  } else if (roteamentoTextEl) {
    roteamentoTextEl.innerHTML = 'Siga pela <span class="font-mono font-semibold">PA-151 e PA-483</span> rumo ao porto.';
  }

  // Notificação Push no Mockup do Motorista
  const pushTitleEl = document.getElementById('driver-push-title');
  const pushBodyEl = document.getElementById('driver-push-body');
  const pushIconEl = document.getElementById('driver-push-icon');
  if (pushTitleEl) pushTitleEl.textContent = 'Z-Flow Torre: Reprogramação de Janela';
  if (pushBodyEl) pushBodyEl.textContent = 'Decisão Z-Flow aplicada. Nova janela: 16:30. Aguarde na Área de Despacho (ADA).';
  if (pushIconEl) pushIconEl.className = 'rounded-full bg-emerald-500/20 p-1.5 text-emerald-400';

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

/**
 * Aplica a Decisão Operacional do Z-Flow e propaga para toda a plataforma
 * @param {string} decisionKey - 'A', 'B' ou 'C'
 */
function applyZFlowDecision(decisionKey = 'C') {
  ZFlowState.appliedDecision = decisionKey;

  // Atualizar Cards de Pátios
  const patioNortePct = document.getElementById('patio-norte-pct');
  const patioNorteVagas = document.getElementById('patio-norte-vagas');
  const patioNorteBar = document.getElementById('patio-norte-bar');
  const patioNorteEspera = document.getElementById('patio-norte-espera');
  const patioNorteBadge = document.getElementById('patio-norte-badge');
  const patioNortePrevisao = document.getElementById('patio-norte-previsao');

  if (patioNortePct) patioNortePct.textContent = '71%';
  if (patioNorteVagas) patioNorteVagas.textContent = '142 / 200 vagas (Aliviado via ADA)';
  if (patioNorteBar) {
    patioNorteBar.style.width = '71%';
    patioNorteBar.className = 'h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400';
  }
  if (patioNorteEspera) patioNorteEspera.textContent = '25 min';
  if (patioNorteBadge) {
    patioNorteBadge.textContent = 'Controlado';
    patioNorteBadge.className = 'rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-400 ring-1 ring-inset ring-emerald-500/30';
  }
  if (patioNortePrevisao) {
    patioNortePrevisao.className = 'mt-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-300';
    patioNortePrevisao.innerHTML = `
      <div class="flex items-center justify-between font-semibold">
        <span class="flex items-center gap-1"><i data-lucide="check-circle-2" class="h-3.5 w-3.5 text-emerald-400"></i> Estado:</span>
        <span class="font-mono text-emerald-200">Estado controlado (71%)</span>
      </div>
      <p class="mt-1 text-[11px] text-emerald-400/90 font-mono">Decisão Z-Flow aplicada · Fluxo regularizado</p>
    `;
  }

  // 3. Atualizar Estado do Motorista
  ZFlowState.driver.currentWindow = '16:30 – 16:50';
  ZFlowState.driver.windowStatus = 'Reprogramada (16:30)';
  ZFlowState.driver.routeStatus = 'Área de Despacho (ADA)';
  renderOperationalPassport(ZFlowState.driver);

  // 4. Fechar modais e exibir Toast
  closeImpactModal();
  closeReplayModal();
  showZFlowToast('Decisão Z-Flow aplicada com sucesso! Instruções enviadas aos 43 motoristas.');

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// --------------------------------------------------------------------------
// 11. Inicialização e Listeners do Impact Engine
// --------------------------------------------------------------------------
function initImpactEngine() {
  // Botões de Abertura dos Modais
  const btnOpenImpact = document.getElementById('btn-open-impact-engine');
  const btnOpenImpactAlert = document.getElementById('btn-analisar-impacto-alerta');
  const btnOpenReplay = document.getElementById('btn-open-replay');
  const btnAprovarRetencao = document.getElementById('btn-aprovar-retencao-ada');

  if (btnOpenImpact) btnOpenImpact.addEventListener('click', openImpactModal);
  if (btnOpenImpactAlert) btnOpenImpactAlert.addEventListener('click', openImpactModal);
  if (btnOpenReplay) btnOpenReplay.addEventListener('click', openReplayModal);
  if (btnAprovarRetencao) btnAprovarRetencao.addEventListener('click', () => applyZFlowDecision('C'));

  // Botões de Fechamento dos Modais
  const closeImpactBtn = document.getElementById('modal-impact-close');
  const cancelImpactBtn = document.getElementById('btn-modal-cancel');
  const closeReplayBtn = document.getElementById('modal-replay-close');
  const cancelReplayBtn = document.getElementById('btn-replay-close');

  if (closeImpactBtn) closeImpactBtn.addEventListener('click', closeImpactModal);
  if (cancelImpactBtn) cancelImpactBtn.addEventListener('click', closeImpactModal);
  if (closeReplayBtn) closeReplayBtn.addEventListener('click', closeReplayModal);
  if (cancelReplayBtn) cancelReplayBtn.addEventListener('click', closeReplayModal);

  // Botões de Aplicação da Decisão
  const applyModalBtn = document.getElementById('btn-modal-apply-decision');
  const applyReplayBtn = document.getElementById('btn-replay-apply-action');

  if (applyModalBtn) applyModalBtn.addEventListener('click', () => applyZFlowDecision(ZFlowState.selectedDecision || 'C'));
  if (applyReplayBtn) applyReplayBtn.addEventListener('click', () => applyZFlowDecision('C'));

  // Seleção de Alternativas de Decisão (A, B, C)
  const decisionCards = document.querySelectorAll('#decision-cards-container .decision-card');
  decisionCards.forEach((card) => {
    card.addEventListener('click', () => {
      const decision = card.dataset.decision;
      ZFlowState.selectedDecision = decision;

      decisionCards.forEach((c) => {
        const isThis = c.dataset.decision === decision;
        c.classList.toggle('selected', isThis);
        const btn = c.querySelector('.btn-select-decision');
        if (btn) {
          if (isThis) {
            btn.textContent = '✓ Alternativa Selecionada';
            btn.className = 'btn-select-decision mt-4 w-full rounded-lg bg-emerald-500 py-2 text-xs font-bold text-slate-950 shadow';
          } else {
            btn.textContent = `Simular Opção ${c.dataset.decision}`;
            btn.className = 'btn-select-decision mt-4 w-full rounded-lg border border-slate-700 bg-slate-800/80 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700 transition-colors';
          }
        }
      });
    });
  });

  // Timeline do Replay
  const replayButtons = document.querySelectorAll('#replay-timeline-buttons .replay-step');
  replayButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const step = parseInt(btn.dataset.step, 10);
      renderOperationalReplay(step);
    });
  });

  // Inicializar Passaporte na Carga
  renderOperationalPassport(ZFlowState.driver);
  // Inicializar Módulo Hidro-Meteorológico
  initHydroWeatherModule();
}

/**
 * ==========================================================================
 * Z-FLOW 3.0 · MÓDULO HIDRO-METEOROLÓGICO & MOTOR DE REGRAS PREDITIVO
 * Clima Open-Meteo (Barcarena) + Tábua de Marés (Porto DHN 10140)
 * ==========================================================================
 */

const HydroWeatherState = {
  mode: 'live', // 'live' ou 'simulated'
  currentScenario: 'low-tide',
  weather: {
    temperature: 29.4,
    rainMm: 0.0,
    windSpeedKm: 14.2,
    visibilityM: 10000,
    humidity: 78,
    source: 'Open-Meteo REST API (Live Barcarena)',
  },
  tide: {
    height: 1.62,
    status: 'Vazante · Baixa-mar',
    trendText: '▼ -0.38m/h',
    maxDraft: 11.3,
  },
  rulesResult: {
    riskLevel: 'CRÍTICO',
    message: 'Maré baixa (1.62m) restringe atracação do Navio Alpha no Terminal 2. Atraso previsto: +2h.',
  },
};

/**
 * Calcula o Modelo Harmônico de Tábua de Marés de Vila do Conde (DHN - Porto 10140)
 */
function calculateTideState(date = new Date()) {
  const timeHours = date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
  const phaseM2 = ((timeHours % 12.42) / 12.42) * 2 * Math.PI - 1.2;
  const height = 2.4 + 1.15 * Math.sin(phaseM2) + 0.35 * Math.sin(2 * phaseM2);
  const heightVal = Math.max(0.6, Math.min(4.2, height));
  const derivative = 1.15 * Math.cos(phaseM2);

  let status = 'Estável';
  let trendText = '▶ ±0.0m/h';
  if (derivative > 0.15) {
    status = 'Enchente (Subindo)';
    trendText = '▲ +0.42m/h';
  } else if (derivative < -0.15) {
    status = 'Vazante · Baixa-mar';
    trendText = '▼ -0.38m/h';
  } else if (heightVal > 3.0) {
    status = 'Preamar (Maré Alta)';
    trendText = '▲ Pico';
  } else {
    status = 'Baixa-mar';
    trendText = '▼ Estável';
  }

  const maxDraft = (10.5 + heightVal - 0.8).toFixed(1);

  return {
    height: parseFloat(heightVal.toFixed(2)),
    status,
    trendText,
    maxDraft: parseFloat(maxDraft),
  };
}

/**
 * Busca dados reais de tempo na API aberta da Open-Meteo
 */
async function fetchLiveWeatherData() {
  try {
    const res = await fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=-1.501&longitude=-48.68&current=temperature_2m,relative_humidity_2m,precipitation,rain,wind_speed_10m,visibility'
    );
    if (!res.ok) throw new Error('Falha na resposta da API');
    const data = await res.json();

    HydroWeatherState.weather = {
      temperature: data.current.temperature_2m || 29.0,
      rainMm: data.current.rain || data.current.precipitation || 0.0,
      windSpeedKm: data.current.wind_speed_10m || 14.0,
      visibilityM: data.current.visibility || 10000,
      humidity: data.current.relative_humidity_2m || 75,
      source: 'Open-Meteo REST API (Live Barcarena)',
    };
  } catch (err) {
    console.warn('[Z-Flow Weather] Usando dados locais resilientes:', err);
    HydroWeatherState.weather = {
      temperature: 29.4,
      rainMm: 0.0,
      windSpeedKm: 14.2,
      visibilityM: 10000,
      humidity: 78,
      source: 'Z-Flow Engine (Fallback)',
    };
  }

  HydroWeatherState.tide = calculateTideState(new Date());
  evaluateHydroRules();
  updateHydroWeatherDisplay();
}

/**
 * Motor de Regras Preditivo: Cruza Clima e Marés com a Logística Intermodal
 */
function evaluateHydroRules() {
  const { weather, tide } = HydroWeatherState;
  let riskLevel = 'NORMAL';
  let message = 'Condições meteorológicas e de maré ideais. Corredor 10km e berços de atracação sem restrições.';

  // Regra 1: Maré Baixa vs. Calado Navio Alpha (exige 11.8m)
  if (tide.maxDraft < 11.8) {
    riskLevel = 'CRÍTICO';
    message = `Maré baixa (${tide.height}m) restringe atracação do Navio Alpha no Terminal 2 (calado seguro ${tide.maxDraft}m < 11.8m). Atraso previsto: +2h.`;
  }
  // Regra 2: Chuva Forte / Visibilidade na PA-151/PA-483
  else if (weather.rainMm >= 25 || weather.visibilityM <= 1500) {
    riskLevel = 'ALTO';
    message = `Chuva intensa (${weather.rainMm}mm/h) e visibilidade reduzida no Corredor PA-151. Trânsito terrestre com velocidade reduzida (-50%) e risco de atraso nas janelas.`;
  }
  // Regra 3: Vento Forte nos Guindastes STS de Vila do Conde
  else if (weather.windSpeedKm >= 45) {
    riskLevel = 'ALTO';
    message = `Ventos de ${weather.windSpeedKm}km/h ultrapassam limite seguro de içamento dos portêineres STS. Operação de contêineres em stand-by.`;
  }

  HydroWeatherState.rulesResult = { riskLevel, message };
}

/**
 * Atualiza os Elementos de Interface do Monitor Hidro-Meteorológico
 */
function updateHydroWeatherDisplay() {
  const { weather, tide, rulesResult } = HydroWeatherState;

  // 1. Tábua de Marés
  const tideHeightEl = document.getElementById('tide-current-height');
  const tideStatusBadge = document.getElementById('tide-status-badge');
  const tideTrendEl = document.getElementById('tide-trend-text');
  const tideMeterBar = document.getElementById('tide-meter-bar');
  const tideMaxDraftEl = document.getElementById('tide-max-draft');
  const terminal2DraftEl = document.getElementById('terminal-2-draft-val');

  if (tideHeightEl) tideHeightEl.textContent = `${tide.height}m`;
  if (tideTrendEl) tideTrendEl.textContent = tide.trendText;
  if (tideMaxDraftEl) {
    const isRestricted = tide.maxDraft < 11.8;
    tideMaxDraftEl.innerHTML = `${tide.maxDraft}m <span class="text-[9px] ${isRestricted ? 'text-rose-400 font-bold' : 'text-emerald-400 font-normal'}">(${isRestricted ? 'Restrito < 11.8m' : 'Livre'})</span>`;
  }
  if (terminal2DraftEl) {
    terminal2DraftEl.textContent = `${tide.maxDraft}m (${tide.maxDraft < 11.8 ? 'Exige 11.8m' : 'Livre'})`;
    terminal2DraftEl.className = `font-mono ${tide.maxDraft < 11.8 ? 'text-rose-400' : 'text-emerald-400'} font-semibold`;
  }

  if (tideStatusBadge) {
    tideStatusBadge.textContent = tide.status.split(' · ')[0].split(' (')[0];
    if (tide.maxDraft < 11.8) {
      tideStatusBadge.className = 'rounded bg-rose-500/20 px-1.5 py-0.5 text-[9px] font-bold text-rose-300 ring-1 ring-rose-500/30';
    } else {
      tideStatusBadge.className = 'rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300 ring-1 ring-emerald-500/30';
    }
  }

  if (tideMeterBar) {
    const pct = Math.min(100, Math.max(10, Math.round((tide.height / 4.0) * 100)));
    tideMeterBar.style.width = `${pct}%`;
  }

  // 2. Rodovias PA-151 / PA-483
  const roadRainEl = document.getElementById('road-rain-mm');
  const roadVisibEl = document.getElementById('road-visibility-text');
  const roadBadge = document.getElementById('road-weather-badge');
  const roadSpeedEl = document.getElementById('road-speed-est');
  const roadDelayEl = document.getElementById('road-delay-est');

  if (roadRainEl) roadRainEl.innerHTML = `${weather.rainMm.toFixed(1)} <span class="text-xs font-normal text-slate-400">mm/h</span>`;
  if (roadVisibEl) roadVisibEl.textContent = `Visib: ${(weather.visibilityM / 1000).toFixed(1)}km`;

  if (weather.rainMm >= 25 || weather.visibilityM <= 1500) {
    if (roadBadge) {
      roadBadge.textContent = 'Atenção';
      roadBadge.className = 'rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300 ring-1 ring-amber-500/30';
    }
    if (roadSpeedEl) {
      roadSpeedEl.textContent = '30 km/h (Alerta)';
      roadSpeedEl.className = 'font-mono font-bold text-amber-400';
    }
    if (roadDelayEl) {
      roadDelayEl.textContent = '+25 min';
      roadDelayEl.className = 'font-mono font-bold text-amber-300';
    }
  } else {
    if (roadBadge) {
      roadBadge.textContent = 'Seco · Fluidez';
      roadBadge.className = 'rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300';
    }
    if (roadSpeedEl) {
      roadSpeedEl.textContent = '60 km/h (Normal)';
      roadSpeedEl.className = 'font-mono font-bold text-emerald-400';
    }
    if (roadDelayEl) {
      roadDelayEl.textContent = '+0 min';
      roadDelayEl.className = 'font-mono text-slate-200';
    }
  }

  // 3. Ventos Portuários
  const portWindSpeedEl = document.getElementById('port-wind-speed');
  const portWindBadge = document.getElementById('port-wind-badge');
  const portCraneStatusEl = document.getElementById('port-crane-status');
  const portProductivityEl = document.getElementById('port-productivity-est');

  if (portWindSpeedEl) portWindSpeedEl.innerHTML = `${weather.windSpeedKm.toFixed(1)} <span class="text-xs font-normal text-slate-400">km/h</span>`;

  if (weather.windSpeedKm >= 45) {
    if (portWindBadge) {
      portWindBadge.textContent = 'Atenção';
      portWindBadge.className = 'rounded bg-rose-500/20 px-1.5 py-0.5 text-[9px] font-bold text-rose-300 ring-1 ring-rose-500/30';
    }
    if (portCraneStatusEl) {
      portCraneStatusEl.textContent = 'Parada Preventiva';
      portCraneStatusEl.className = 'font-mono font-bold text-rose-400';
    }
    if (portProductivityEl) {
      portProductivityEl.textContent = '20% (Apenas pátio)';
      portProductivityEl.className = 'font-mono text-rose-300';
    }
  } else {
    if (portWindBadge) {
      portWindBadge.textContent = 'Limite 45 km/h';
      portWindBadge.className = 'rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300';
    }
    if (portCraneStatusEl) {
      portCraneStatusEl.textContent = '100% Liberados';
      portCraneStatusEl.className = 'font-mono font-bold text-emerald-400';
    }
    if (portProductivityEl) {
      portProductivityEl.textContent = '100% Nominal';
      portProductivityEl.className = 'font-mono text-slate-200';
    }
  }

  // 4. Diagnóstico Preditivo
  const hydroRuleBox = document.getElementById('hydro-rule-box');
  const hydroRiskLevel = document.getElementById('hydro-risk-level');
  const hydroRuleMessage = document.getElementById('hydro-rule-message');
  const btnHydroApply = document.getElementById('btn-hydro-apply-action');

  if (hydroRiskLevel) hydroRiskLevel.textContent = rulesResult.riskLevel;
  if (hydroRuleMessage) hydroRuleMessage.textContent = rulesResult.message;

  if (rulesResult.riskLevel === 'CRÍTICO') {
    if (hydroRuleBox) hydroRuleBox.classList.remove('is-warning', 'is-normal');
    if (hydroRiskLevel) hydroRiskLevel.className = 'rounded bg-rose-500/20 px-1.5 py-0.5 text-[9px] font-bold text-rose-300';
    if (btnHydroApply) {
      btnHydroApply.style.display = 'flex';
      btnHydroApply.innerHTML = `<i data-lucide="sparkles" class="h-3.5 w-3.5"></i> Mitigar com Z-Flow (ADA)`;
    }
  } else if (rulesResult.riskLevel === 'ALTO') {
    if (hydroRuleBox) hydroRuleBox.classList.remove('is-normal');
    if (hydroRuleBox) hydroRuleBox.classList.add('is-warning');
    if (hydroRiskLevel) hydroRiskLevel.className = 'rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300';
    if (btnHydroApply) {
      btnHydroApply.style.display = 'flex';
      btnHydroApply.innerHTML = `<i data-lucide="refresh-cw" class="h-3.5 w-3.5"></i> Ajustar Tolerâncias de Janela`;
    }
  } else {
    if (hydroRuleBox) {
      hydroRuleBox.classList.remove('is-warning');
      hydroRuleBox.classList.add('is-normal');
    }
    if (hydroRiskLevel) hydroRiskLevel.className = 'rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300';
    if (btnHydroApply) {
      btnHydroApply.style.display = 'none';
    }
  }

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

/**
 * Simula Cenários Específicos para Demonstração Intermodal
 */
function setWeatherScenario(scenarioType) {
  const badgeEl = document.getElementById('weather-api-badge');

  if (scenarioType === 'low-tide') {
    HydroWeatherState.mode = 'simulated';
    HydroWeatherState.tide = {
      height: 1.62,
      status: 'Vazante · Baixa-mar',
      trendText: '▼ -0.38m/h',
      maxDraft: 11.3,
    };
    HydroWeatherState.weather = {
      temperature: 30.2,
      rainMm: 0.0,
      windSpeedKm: 14.2,
      visibilityM: 10000,
      humidity: 72,
      source: 'Leitura operacional: Maré Baixa Crítica',
    };
    if (badgeEl) {
      badgeEl.innerHTML = `<span class="h-1.5 w-1.5 rounded-full bg-rose-400"></span> Leitura: Maré Baixa`;
      badgeEl.className = 'flex items-center gap-1 rounded-full bg-rose-500/10 px-2 py-0.5 text-[9px] font-bold text-rose-300 ring-1 ring-inset ring-rose-500/30';
    }
    showZFlowToast('Cenário ativado: Maré baixa no canal de Vila do Conde.');
  } else if (scenarioType === 'storm') {
    HydroWeatherState.mode = 'simulated';
    HydroWeatherState.tide = {
      height: 2.85,
      status: 'Preamar · Calado Livre',
      trendText: '▲ +0.12m/h',
      maxDraft: 12.5,
    };
    HydroWeatherState.weather = {
      temperature: 24.1,
      rainMm: 42.5,
      windSpeedKm: 28.0,
      visibilityM: 800,
      humidity: 98,
      source: 'Leitura operacional: Chuva PA-151',
    };
    if (badgeEl) {
      badgeEl.innerHTML = `<span class="h-1.5 w-1.5 rounded-full bg-amber-400"></span> Leitura: Chuva PA-151`;
      badgeEl.className = 'flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[9px] font-bold text-amber-300 ring-1 ring-inset ring-amber-500/30';
    }
    showZFlowToast('Cenário ativado: Tempestade torrencial no Corredor 10km.');
  } else if (scenarioType === 'wind') {
    HydroWeatherState.mode = 'simulated';
    HydroWeatherState.tide = {
      height: 2.7,
      status: 'Estável',
      trendText: '▶ ±0.0m/h',
      maxDraft: 12.4,
    };
    HydroWeatherState.weather = {
      temperature: 28.0,
      rainMm: 2.0,
      windSpeedKm: 52.4,
      visibilityM: 6000,
      humidity: 80,
      source: 'Leitura operacional: Rajada Portuária',
    };
    if (badgeEl) {
      badgeEl.innerHTML = `<span class="h-1.5 w-1.5 rounded-full bg-blue-400"></span> Leitura: Rajadas STS`;
      badgeEl.className = 'flex items-center gap-1 rounded-full bg-blue-500/10 px-2 py-0.5 text-[9px] font-bold text-blue-300 ring-1 ring-inset ring-blue-500/30';
    }
    showZFlowToast('Cenário ativado: Ventos fortes com parada preventiva de STS.');
  } else {
    // Restaurar ao vivo
    HydroWeatherState.mode = 'live';
    fetchLiveWeatherData();
    if (badgeEl) {
      badgeEl.innerHTML = `<span class="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400"></span> Open-Meteo & DHN 10140 (Ao Vivo)`;
      badgeEl.className = 'flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[9px] font-bold text-emerald-400 ring-1 ring-inset ring-emerald-500/30';
    }
    showZFlowToast('Dados meteorológicos em tempo real restaurados.');
    return;
  }

  evaluateHydroRules();
  updateHydroWeatherDisplay();
}

/**
 * Inicialização e Listeners do Módulo Hidro-Meteorológico
 */
function initHydroWeatherModule() {
  // Listener da ação operacional de mitigação
  const btnLowTide = document.getElementById('btn-sim-low-tide');
  const btnStorm = document.getElementById('btn-sim-storm');
  const btnWind = document.getElementById('btn-sim-wind');
  const btnRestore = document.getElementById('btn-restore-live-weather');
  const btnApplyHydro = document.getElementById('btn-hydro-apply-action');

  if (btnLowTide) btnLowTide.addEventListener('click', () => setWeatherScenario('low-tide'));
  if (btnStorm) btnStorm.addEventListener('click', () => setWeatherScenario('storm'));
  if (btnWind) btnWind.addEventListener('click', () => setWeatherScenario('wind'));
  if (btnRestore) btnRestore.addEventListener('click', () => setWeatherScenario('live'));
  if (btnApplyHydro) btnApplyHydro.addEventListener('click', () => applyZFlowDecision('C'));

  // Buscar dados ao vivo na inicialização
  fetchLiveWeatherData();

  // Atualização periódica a cada 5 minutos
  setInterval(fetchLiveWeatherData, 5 * 60 * 1000);
}

