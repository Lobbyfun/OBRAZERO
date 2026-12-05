import { DEFAULT_DECIMAL_POLICY, type DecimalPolicy, type EconomicBreakdownV2 } from './types';

const SCALE = 1_000_000n; // 6-decimal fixed-point exact integer arithmetic

function toScaled(value: number): bigint {
  return BigInt(Math.round(value * 1_000_000));
}

function fromScaled(scaled: bigint, decimals: number): number {
  const num = Number(scaled) / Number(SCALE);
  const factor = Math.pow(10, decimals);
  return Math.round((num + Number.EPSILON) * factor) / factor;
}

export function roundDecimal(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Resta exacta con aritmética escalada entera: a - b.
 */
export function exactSubtract(a: number, b: number, decimals = 4): number {
  return fromScaled(toScaled(a) - toScaled(b), decimals);
}

/**
 * Suma exacta con aritmética escalada entera: a + b.
 */
export function exactAdd(a: number, b: number, decimals = 2): number {
  return fromScaled(toScaled(a) + toScaled(b), decimals);
}

/**
 * Multiplicación exacta con aritmética escalada entera: a × b.
 */
export function exactMultiply(a: number, b: number, decimals = 2): number {
  const product = (toScaled(a) * toScaled(b)) / SCALE;
  return fromScaled(product, decimals);
}

export interface DeterministicItemCalcInput {
  /** Qr: cantidad de referencia (especificación / metrado) */
  qr: number | null;
  /** Qp: cantidad presupuestada (ya expresada en la misma unidad que Qr) */
  qp: number | null;
  /** Pr: precio unitario de referencia documentado (opcional) */
  pr: number | null;
  /** Pp: precio unitario presupuestado (opcional) */
  pp: number | null;
  /** Parcial declarado en el presupuesto para control aritmético Qp × Pp */
  declaredPartial?: number | null;
  unitLabel: string;
  policy?: DecimalPolicy;
}

export interface DeterministicItemCalcOutput {
  deltaQ: number | null; // ΔQ = Qp - Qr
  percentVariation: number | null; // (ΔQ / Qr) * 100 cuando Qr > 0
  classification: 'exceso' | 'deficit' | 'coincidencia' | 'no_calculable';
  quantityImpact: number | null; // ΔQ * Pp (signado)
  priceImpact: number | null; // Qr * (Pp - Pr)
  combinedImpact: number | null; // (Qp * Pp) - (Qr * Pr)
  partialCheck: {
    checked: boolean;
    computedPartial: number | null;
    declaredPartial: number | null;
    discrepancy: number | null;
    consistent: boolean | null;
  };
  formulaText: string;
}

/**
 * Motor determinista de cálculo económico y de metrados (Sección 09).
 * Reglas:
 * - ΔQ = Qp − Qr (+ exceso, − déficit, 0 coincidencia)
 * - Variación % = (ΔQ / Qr) × 100 solo cuando Qr > 0
 * - Impacto por cantidad = ΔQ × Pp
 * - Impacto por precio = Qr × (Pp − Pr)
 * - Impacto combinado = (Qp × Pp) − (Qr × Pr)
 * - Control de parcial declarado: Qp × Pp vs parcial
 */
export function calculateDeterministicComparison(
  input: DeterministicItemCalcInput,
): DeterministicItemCalcOutput {
  const policy = input.policy ?? DEFAULT_DECIMAL_POLICY;

  // Partial arithmetic cross-check whenever Qp, Pp and declaredPartial exist
  let partialCheck: DeterministicItemCalcOutput['partialCheck'] = {
    checked: false,
    computedPartial: null,
    declaredPartial: input.declaredPartial ?? null,
    discrepancy: null,
    consistent: null,
  };

  if (
    input.qp !== null &&
    input.pp !== null &&
    input.declaredPartial !== undefined &&
    input.declaredPartial !== null
  ) {
    const computed = exactMultiply(input.qp, input.pp, policy.currencyDecimals);
    const diffPartial = exactSubtract(computed, input.declaredPartial, policy.currencyDecimals);
    partialCheck = {
      checked: true,
      computedPartial: computed,
      declaredPartial: roundDecimal(input.declaredPartial, policy.currencyDecimals),
      discrepancy: diffPartial,
      consistent: Math.abs(diffPartial) <= policy.partialCheckTolerancePen,
    };
  }

  if (input.qr === null || input.qp === null) {
    return {
      deltaQ: null,
      percentVariation: null,
      classification: 'no_calculable',
      quantityImpact: null,
      priceImpact: null,
      combinedImpact: null,
      partialCheck,
      formulaText: 'No calculable: cantidad de referencia o presupuestada ausente/no verificable.',
    };
  }

  const deltaQ = exactSubtract(input.qp, input.qr, policy.quantityDecimals);
  const absDelta = Math.abs(deltaQ);
  const isMatch = absDelta <= policy.quantityMatchTolerance;

  const classification: DeterministicItemCalcOutput['classification'] = isMatch
    ? 'coincidencia'
    : deltaQ > 0
      ? 'exceso'
      : 'deficit';

  // Variación porcentual SOLO cuando Qr > 0
  const percentVariation =
    input.qr > 0 ? roundDecimal((deltaQ / input.qr) * 100, 2) : null;

  // Impacto por cantidad = ΔQ × Pp (null si Pp es null o desconocido)
  const quantityImpact =
    input.pp !== null && input.pp >= 0
      ? exactMultiply(isMatch ? 0 : deltaQ, input.pp, policy.currencyDecimals)
      : null;

  // Impacto por precio = Qr × (Pp − Pr)
  const priceImpact =
    input.pp !== null && input.pr !== null && input.pp >= 0 && input.pr >= 0
      ? exactMultiply(input.qr, exactSubtract(input.pp, input.pr, 4), policy.currencyDecimals)
      : null;

  // Impacto combinado = (Qp × Pp) − (Qr × Pr)
  const combinedImpact =
    input.pp !== null && input.pr !== null && input.pp >= 0 && input.pr >= 0
      ? exactSubtract(
          exactMultiply(input.qp, input.pp, policy.currencyDecimals),
          exactMultiply(input.qr, input.pr, policy.currencyDecimals),
          policy.currencyDecimals,
        )
      : null;

  const pctSuffix = percentVariation !== null ? ` (${percentVariation > 0 ? '+' : ''}${percentVariation}%)` : '';
  const formulaText =
    quantityImpact !== null && input.pp !== null
      ? `ΔQ = ${input.qp} − ${input.qr} = ${deltaQ > 0 ? '+' : ''}${deltaQ} ${input.unitLabel}${pctSuffix} | ΔQ × Pp = ${deltaQ} × S/ ${input.pp.toFixed(2)} = S/ ${quantityImpact.toFixed(2)}`
      : `ΔQ = ${input.qp} − ${input.qr} = ${deltaQ > 0 ? '+' : ''}${deltaQ} ${input.unitLabel}${pctSuffix} | Impacto económico: No cuantificable (sin precio unitario documentado)`;

  return {
    deltaQ: isMatch ? 0 : deltaQ,
    percentVariation: isMatch ? 0 : percentVariation,
    classification,
    quantityImpact,
    priceImpact,
    combinedImpact,
    partialCheck,
    formulaText,
  };
}

export function aggregateEconomicBreakdown(params: {
  itemCalcs: DeterministicItemCalcOutput[];
  omittedWithoutPriceCount: number;
  unquantifiableCount: number;
  policy?: DecimalPolicy;
}): EconomicBreakdownV2 {
  const policy = params.policy ?? DEFAULT_DECIMAL_POLICY;
  let excesos = 0;
  let deficits = 0;
  let impactoNeto = 0;
  let impactoPrecioSum = 0;
  let hasAnyPriceRef = false;
  let impactoCombinadoSum = 0;
  let parcialesInconsistentes = 0;
  let unquantifiable = params.unquantifiableCount;

  for (const c of params.itemCalcs) {
    if (c.partialCheck.checked && c.partialCheck.consistent === false) {
      parcialesInconsistentes++;
    }
    if (c.classification === 'exceso') {
      if (c.quantityImpact !== null) {
        excesos = exactAdd(excesos, Math.abs(c.quantityImpact), policy.currencyDecimals);
        impactoNeto = exactAdd(impactoNeto, c.quantityImpact, policy.currencyDecimals);
      } else {
        unquantifiable++;
      }
    } else if (c.classification === 'deficit') {
      if (c.quantityImpact !== null) {
        deficits = exactAdd(deficits, Math.abs(c.quantityImpact), policy.currencyDecimals);
        impactoNeto = exactAdd(impactoNeto, c.quantityImpact, policy.currencyDecimals);
      } else {
        unquantifiable++;
      }
    }

    if (c.priceImpact !== null && c.combinedImpact !== null) {
      hasAnyPriceRef = true;
      impactoPrecioSum = exactAdd(impactoPrecioSum, c.priceImpact, policy.currencyDecimals);
      impactoCombinadoSum = exactAdd(impactoCombinadoSum, c.combinedImpact, policy.currencyDecimals);
    }
  }

  return {
    currency: 'PEN',
    excesos_cuantificados: excesos,
    deficits_cuantificados: deficits,
    impacto_neto: impactoNeto,
    exposicion_economica_absoluta: exactAdd(excesos, deficits, policy.currencyDecimals),
    impacto_por_precio: hasAnyPriceRef ? impactoPrecioSum : null,
    impacto_combinado: hasAnyPriceRef ? impactoCombinadoSum : null,
    partidas_omitidas_sin_precio: params.omittedWithoutPriceCount,
    impactos_no_cuantificables: unquantifiable,
    parciales_inconsistentes: parcialesInconsistentes,
    nota_metodologica:
      'Cifras expresadas exclusivamente en Costo Directo (no mezclan Gastos Generales, Utilidad ni IGV). Representan exposición cuantificada por diferencias documentales y NO constituyen pérdida económica comprobada ni sobrevaloración legalmente acreditada.',
  };
}
