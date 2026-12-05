import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('Seguridad de Cloud Firestore (firestore.rules)', () => {
  const rulesText = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');

  it('exige autenticación y propiedad (ownerUid) en todas las colecciones operativas', () => {
    expect(rulesText).toContain('request.auth != null');
    expect(rulesText).toContain('request.auth.uid == ownerUid');
    expect(rulesText).toContain('request.resource.data.ownerUid == request.auth.uid');

    for (const col of ['projects', 'documents', 'inspections', 'findings', 'actions', 'reports']) {
      expect(rulesText).toContain(`match /${col}/`);
    }
  });

  it('incluye denegación por defecto para cualquier colección no declarada y bloquea escritura en normative_sources', () => {
    expect(rulesText).toMatch(/match \/normative_sources\/\{sourceId\}[\s\S]*allow write: if false;/);
    expect(rulesText).toMatch(/match \/\{document=\*\*\}[\s\S]*allow read, write: if false;/);
  });
});
