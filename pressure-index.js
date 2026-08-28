/**
 * Calcula o Índice de Pressão Logística a partir da fila operacional.
 * @param {Object} input
 * @param {number} input.queuedVehicles Veículos na fila do corredor.
 * @param {number} input.yardCapacity Capacidade operacional máxima do pátio.
 * @returns {number} IPL entre 0 e 100.
 */
function calculatePressureIndex({ queuedVehicles, yardCapacity }) {
  if (!Number.isFinite(queuedVehicles) || !Number.isFinite(yardCapacity) || yardCapacity <= 0) {
    throw new Error('queuedVehicles e yardCapacity devem ser números válidos.');
  }

  return Math.min(100, Math.max(0, Math.round((queuedVehicles / yardCapacity) * 100)));
}

module.exports = { calculatePressureIndex };
