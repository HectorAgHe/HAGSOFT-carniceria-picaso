import { csvToRecords, parseCsv } from './csv';

describe('parseCsv', () => {
  it('soporta comillas, comas y comillas escapadas', () => {
    const rows = parseCsv('a,b\n"1,5","dice ""hola"""\n');
    expect(rows).toEqual([
      ['a', 'b'],
      ['1,5', 'dice "hola"'],
    ]);
  });

  it('normaliza encabezados con acentos y espacios', () => {
    const [rec] = csvToRecords('Categoría,Precio Promo\nRes,99');
    expect(rec).toEqual({ categoria: 'Res', precio_promo: '99' });
  });
});
