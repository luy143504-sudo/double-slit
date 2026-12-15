/* ==========================================================================
   Syllabus Unit & Lab Module Registry
   ========================================================================== */

const UNITS = [];
const UNIT_MAP = new Map();

/**
 * Register a CIE 9702 syllabus unit (e.g. waves, electricity, mechanics, particles).
 */
export function registerUnit(unitDef) {
  if (!unitDef || !unitDef.id) throw new Error('Unit definition missing id');
  if (!UNIT_MAP.has(unitDef.id)) {
    UNITS.push(unitDef);
  } else {
    const idx = UNITS.findIndex(u => u.id === unitDef.id);
    UNITS[idx] = unitDef;
  }
  UNIT_MAP.set(unitDef.id, unitDef);
  return unitDef;
}

export function getUnits() {
  return UNITS.slice();
}

export function getUnit(id) {
  return UNIT_MAP.get(id) || null;
}

export function getLabMeta(unitId, modId) {
  const unit = getUnit(unitId);
  if (!unit) return null;
  return unit.tabs.find(t => t.id === modId) || null;
}
