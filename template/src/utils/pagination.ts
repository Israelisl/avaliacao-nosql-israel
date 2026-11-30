import { HttpError } from './http-error';

export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 50;

export interface ParsedPagination {
  page: number;
  limit: number;
  skip: number;
  sort: { createdAt: -1; _id: -1 };
}

/**
 * Converte e limita parâmetros de paginação offset (page/limit) com ordenação estável.
 *
 * Nota sobre paginação por cursor:
 * A paginação por offset (skip/limit) é adequada para coleções pequenas/médias e navegação
 * aleatória por número de página. Em grandes volumes com páginas profundas (skip alto) ou
 * coleções com muitas inserções/remoções concorrentes, a paginação por cursor (keyset, ex.:
 * usando `_id` ou `createdAt + _id` com `$lt`) é preferível porque evita varredura linear
 * dos documentos pulados e elimina duplicações ou saltos entre páginas.
 */
export function parsePagination(rawPage?: unknown, rawLimit?: unknown): ParsedPagination {
  let page = DEFAULT_PAGE;
  if (rawPage !== undefined && rawPage !== '') {
    if (typeof rawPage !== 'string' && typeof rawPage !== 'number') {
      throw new HttpError(400, 'Parâmetro page inválido.');
    }
    const parsed = Number(rawPage);
    if (!Number.isInteger(parsed) || parsed < 1) {
      throw new HttpError(400, 'Parâmetro page deve ser um número inteiro maior ou igual a 1.');
    }
    page = parsed;
  }

  let limit = DEFAULT_LIMIT;
  if (rawLimit !== undefined && rawLimit !== '') {
    if (typeof rawLimit !== 'string' && typeof rawLimit !== 'number') {
      throw new HttpError(400, 'Parâmetro limit inválido.');
    }
    const parsed = Number(rawLimit);
    if (!Number.isInteger(parsed) || parsed < 1) {
      throw new HttpError(400, 'Parâmetro limit deve ser um número inteiro maior ou igual a 1.');
    }
    limit = Math.min(parsed, MAX_LIMIT);
  }

  const skip = (page - 1) * limit;

  return {
    page,
    limit,
    skip,
    sort: { createdAt: -1, _id: -1 },
  };
}
