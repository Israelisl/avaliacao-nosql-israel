import { describe, expect, it } from 'vitest';
import { buildProductFilter } from '../src/utils/query-builders';
import { parsePagination } from '../src/utils/pagination';
import { HttpError } from '../src/utils/http-error';

describe('buildProductFilter', () => {
  it('retorna filtro vazio quando não há parâmetros', () => {
    expect(buildProductFilter({})).toEqual({});
  });

  it('constrói filtros de igualdade, intervalo, comparação e $exists combinados com $and', () => {
    const filter = buildProductFilter({
      ativo: 'true',
      precoMin: '100',
      precoMax: '500',
      estoqueMax: '10',
      somenteComDescricao: 'true',
    });

    expect(filter).toEqual({
      $and: [
        { ativo: true },
        { estoque: { $lte: 10 } },
        { preco: { $gte: 100, $lte: 500 } },
        { descricao: { $exists: true, $nin: [null, ''] } },
      ],
    });
  });

  it('combina filtros com $or quando modo=ou', () => {
    const filter = buildProductFilter({
      ativo: 'false',
      estoqueMax: '5',
      modo: 'ou',
    });

    expect(filter).toEqual({
      $or: [{ ativo: false }, { estoque: { $lte: 5 } }],
    });
  });

  it('escapa caracteres especiais de regex no parâmetro termo', () => {
    const filter = buildProductFilter({ termo: 'monitor (24).*+' });
    expect(filter).toEqual({
      $or: [
        { nome: { $regex: 'monitor \\(24\\)\\.\\*\\+', $options: 'i' } },
        { descricao: { $regex: 'monitor \\(24\\)\\.\\*\\+', $options: 'i' } },
      ],
    });
  });

  it('bloqueia parâmetros não permitidos e tentativas de NoSQL Injection', () => {
    expect(() => buildProductFilter({ preco: { $gt: 0 } })).toThrow(HttpError);
    expect(() => buildProductFilter({ $where: '1 == 1' })).toThrow(HttpError);
    expect(() => buildProductFilter({ ativo: { $ne: false } })).toThrow(HttpError);
  });
});

describe('parsePagination', () => {
  it('aplica padrões page=1, limit=10 e ordenação estável', () => {
    expect(parsePagination()).toEqual({
      page: 1,
      limit: 10,
      skip: 0,
      sort: { createdAt: -1, _id: -1 },
    });
  });

  it('limita estritamente limit ao máximo de 50 quando o cliente envia 100', () => {
    expect(parsePagination('2', '100')).toEqual({
      page: 2,
      limit: 50,
      skip: 50,
      sort: { createdAt: -1, _id: -1 },
    });
  });

  it('rejeita page ou limit inválidos', () => {
    expect(() => parsePagination('0', '10')).toThrow(HttpError);
    expect(() => parsePagination('1', '-5')).toThrow(HttpError);
  });
});
