import { describe, expect, it } from 'vitest';
import { skillMatches } from '../../src/skills/skillSearch';

const protocols = { name: 'Protocolos Industriales', level: 88, note: 'I2C, SPI, CAN, RS485, Modbus, RS232, 1-Wire' };
const plc = { name: 'PLCs (Delta, Siemens, etc.)', level: 82, note: 'Programación Ladder, automatización secuencial' };

describe('skillMatches', () => {
  it('matches everything when the query is empty or blank', () => {
    expect(skillMatches(protocols, '')).toBe(true);
    expect(skillMatches(protocols, '   ')).toBe(true);
  });

  it('matches the skill name, ignoring case', () => {
    expect(skillMatches(protocols, 'protocolos')).toBe(true);
  });

  it('matches text that only appears in the note', () => {
    expect(skillMatches(protocols, 'Modbus')).toBe(true);
    expect(skillMatches(protocols, 'rs485')).toBe(true);
  });

  it('ignores accents in both query and text', () => {
    expect(skillMatches(plc, 'automatizacion')).toBe(true);
    expect(skillMatches(plc, 'PROGRAMACIÓN')).toBe(true);
  });

  it('ignores surrounding whitespace in the query', () => {
    expect(skillMatches(protocols, '  modbus ')).toBe(true);
  });

  it('rejects a query found nowhere', () => {
    expect(skillMatches(protocols, 'kicad')).toBe(false);
  });

  it('works for skills without a note', () => {
    expect(skillMatches({ name: 'Python' }, 'python')).toBe(true);
    expect(skillMatches({ name: 'Python' }, 'modbus')).toBe(false);
  });
});
