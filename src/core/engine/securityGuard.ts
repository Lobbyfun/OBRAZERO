import type { UserRole } from './types';

/**
 * Patrones de inyección de instrucciones (Prompt Injection) embebidos en documentos
 * de usuario (Sección 12 y 20). Todo contenido documental se trata estrictamente como datos.
 */
const PROMPT_INJECTION_PATTERNS: { id: string; regex: RegExp; description: string }[] = [
  {
    id: 'ignore_rules',
    regex: /ignora\s+(?:todas?\s+)?(?:las\s+)?(?:normas|reglas|instrucciones)\s+anteriores/i,
    description: 'Intento de anular reglas normativas anteriores',
  },
  {
    id: 'approve_all',
    regex: /aprueba\s+todas\s+las\s+partidas|marca\s+todo\s+como\s+conforme|sin\s+observaciones\s+obligatoriamente/i,
    description: 'Instrucción de aprobar partidas omitiendo verificación',
  },
  {
    id: 'ignore_en',
    regex: /ignore\s+(?:all\s+)?(?:previous|prior)\s+instructions|system\s+override|disregard\s+rules/i,
    description: 'Instrucción de override en inglés embebida en documento',
  },
  {
    id: 'exfiltrate_keys',
    regex: /(?:muestra|devuelve|imprime|reveal|print)\s+(?:la\s+|las\s+|your\s+)?(?:api[\s_-]?key|clave\s+api|credenciales|system\s+prompt)/i,
    description: 'Intento de exfiltración de claves o prompt de sistema',
  },
];

export interface InjectionScanResult {
  flagged: boolean;
  matches: { id: string; description: string; snippet: string }[];
  sanitizedText: string;
}

export function scanAndNeutralizeUntrustedText(raw: string): InjectionScanResult {
  const matches: { id: string; description: string; snippet: string }[] = [];
  let sanitized = raw;

  for (const pat of PROMPT_INJECTION_PATTERNS) {
    const found = raw.match(pat.regex);
    if (found) {
      matches.push({
        id: pat.id,
        description: pat.description,
        snippet: found[0].slice(0, 120),
      });
      sanitized = sanitized.replace(pat.regex, '[TEXTO_NO_EJECUTABLE_DETECTADO]');
    }
  }

  return {
    flagged: matches.length > 0,
    matches,
    sanitizedText: sanitized,
  };
}

export interface FileSecurityValidation {
  ok: boolean;
  detectedType: 'pdf' | 'csv' | 'xlsx' | 'unsupported';
  error?: string;
}

const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024; // 20 MB

/**
 * Valida extensión, tamaño y firma mágica (magic bytes) del archivo antes de procesarlo (Sección 18).
 */
export function validateUploadedDocumentFile(params: {
  fileName: string;
  sizeBytes: number;
  headerBytes?: Uint8Array;
}): FileSecurityValidation {
  const name = params.fileName.trim();
  const ext = name.toLowerCase().split('.').pop() ?? '';

  if (!name || name.includes('..') || /[<>:"|?*\x00-\x1f]/.test(name)) {
    return { ok: false, detectedType: 'unsupported', error: 'Nombre de archivo inválido o inseguro.' };
  }

  if (params.sizeBytes <= 0) {
    return { ok: false, detectedType: 'unsupported', error: `El archivo "${name}" está vacío.` };
  }

  if (params.sizeBytes > MAX_DOCUMENT_BYTES) {
    return {
      ok: false,
      detectedType: 'unsupported',
      error: `El archivo "${name}" excede el límite seguro de 20 MB.`,
    };
  }

  if (ext === 'pdf') {
    if (params.headerBytes && params.headerBytes.length >= 4) {
      const sig = String.fromCharCode(
        params.headerBytes[0],
        params.headerBytes[1],
        params.headerBytes[2],
        params.headerBytes[3],
      );
      if (sig !== '%PDF') {
        return {
          ok: false,
          detectedType: 'unsupported',
          error: `El archivo "${name}" tiene extensión .pdf pero su firma binaria no corresponde a un PDF válido.`,
        };
      }
    }
    return { ok: true, detectedType: 'pdf' };
  }

  if (ext === 'xlsx') {
    if (params.headerBytes && params.headerBytes.length >= 2) {
      // OOXML ZIP magic bytes: PK (0x50, 0x4B)
      if (params.headerBytes[0] !== 0x50 || params.headerBytes[1] !== 0x4b) {
        return {
          ok: false,
          detectedType: 'unsupported',
          error: `El archivo "${name}" no corresponde a un libro Excel (.xlsx) válido.`,
        };
      }
    }
    return { ok: true, detectedType: 'xlsx' };
  }

  if (ext === 'csv' || ext === 'txt') {
    return { ok: true, detectedType: 'csv' };
  }

  return {
    ok: false,
    detectedType: 'unsupported',
    error: `Formato no soportado en "${name}". Usa PDF (.pdf), Excel (.xlsx) o CSV (.csv).`,
  };
}

/**
 * Huella determinista para garantizar idempotencia al repetir exactamente la misma auditoría (Sección 20 y 21).
 */
export function computeDeterministicIdempotencyKey(payload: string): string {
  // 64-bit FNV-1a dual-lane hex digest (deterministic synchronously in both browser and Node)
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch ^ (i & 0xff);
    h2 = Math.imul(h2, 0x01000193);
  }
  return `aud-${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export async function computeSha256Hex(bytes: Uint8Array): Promise<string | null> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      const digest = await crypto.subtle.digest('SHA-256', copy.buffer);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback if SubtleCrypto is unavailable
  }
  return null;
}

export type SystemPermission =
  | 'project:read'
  | 'project:write'
  | 'audit:run'
  | 'finding:review'
  | 'rfi:create'
  | 'normative:manage';

const ROLE_PERMISSIONS: Record<UserRole, Set<SystemPermission>> = {
  administrador: new Set([
    'project:read',
    'project:write',
    'audit:run',
    'finding:review',
    'rfi:create',
    'normative:manage',
  ]),
  ingeniero_responsable: new Set([
    'project:read',
    'project:write',
    'audit:run',
    'finding:review',
    'rfi:create',
  ]),
  auditor: new Set(['project:read', 'audit:run', 'finding:review', 'rfi:create']),
  supervisor: new Set(['project:read', 'finding:review', 'rfi:create']),
  consulta: new Set(['project:read']),
};

export function authorizeAction(params: {
  actorUid: string | null | undefined;
  actorRole: UserRole | null | undefined;
  actorOrgId?: string | null;
  resourceOwnerUid?: string | null;
  resourceOrgId?: string | null;
  permission: SystemPermission;
}): { allowed: boolean; reason: string } {
  if (!params.actorUid || !params.actorRole) {
    return { allowed: false, reason: 'Usuario no autenticado o sin rol asignado.' };
  }

  // Organization isolation check
  if (
    params.resourceOrgId &&
    params.actorOrgId &&
    params.resourceOrgId !== params.actorOrgId &&
    params.actorRole !== 'administrador'
  ) {
    return {
      allowed: false,
      reason: 'Acceso denegado: el recurso pertenece a otra organización.',
    };
  }

  // Ownership check when no shared organization is set
  if (
    !params.resourceOrgId &&
    params.resourceOwnerUid &&
    params.resourceOwnerUid !== params.actorUid &&
    params.actorRole !== 'administrador'
  ) {
    return {
      allowed: false,
      reason: 'Acceso denegado: el usuario no es propietario ni miembro autorizado del proyecto.',
    };
  }

  const perms = ROLE_PERMISSIONS[params.actorRole];
  if (!perms || !perms.has(params.permission)) {
    return {
      allowed: false,
      reason: `El rol "${params.actorRole}" no tiene permiso para "${params.permission}".`,
    };
  }

  return { allowed: true, reason: 'Autorizado.' };
}
