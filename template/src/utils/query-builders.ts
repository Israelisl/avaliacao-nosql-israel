import mongoose, { FilterQuery } from 'mongoose';
import { HttpError } from './http-error';

const ALLOWED_QUERY_PARAMS = new Set([
  'ativo',
  'categoriaId',
  'precoMin',
  'precoMax',
  'estoqueMax',
  'termo',
  'somenteComDescricao',
  'modo',
  'page',
  'limit',
]);

const MAX_SEARCH_TERM_LENGTH = 50;

function readScalarParam(query: Record<string, unknown>, key: string): string | undefined {
  const value = query[key];
  if (value === undefined) return undefined;
  if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') {
    throw new HttpError(400, `Formato inválido para o parâmetro "${key}".`);
  }
  const normalized = String(value).trim();
  return normalized.length > 0 ? normalized : undefined;
}

function parseNonNegativeNumber(raw: string, fieldName: string): number {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new HttpError(400, `O parâmetro "${fieldName}" deve ser um número válido maior ou igual a zero.`);
  }
  return parsed;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Constrói filtros MongoDB estritamente a partir de uma allowlist de parâmetros permitidos.
 * Nunca repassa `req.query` diretamente para o Mongoose, prevenindo NoSQL Injection.
 */
export function buildProductFilter(query: Record<string, unknown>): FilterQuery<unknown> {
  if (!query || typeof query !== 'object' || Array.isArray(query)) {
    throw new HttpError(400, 'Parâmetros de consulta inválidos.');
  }

  for (const key of Object.keys(query)) {
    if (!ALLOWED_QUERY_PARAMS.has(key) || key.startsWith('$')) {
      throw new HttpError(400, `Parâmetro de filtro não permitido: "${key}".`);
    }
    const rawVal = query[key];
    if (
      rawVal !== undefined &&
      typeof rawVal !== 'string' &&
      typeof rawVal !== 'number' &&
      typeof rawVal !== 'boolean'
    ) {
      throw new HttpError(400, `Valor inválido para o parâmetro "${key}".`);
    }
  }

  const conditions: FilterQuery<unknown>[] = [];

  // 1. Igualdade: ativo ("true" ou "false")
  const ativoRaw = readScalarParam(query, 'ativo');
  if (ativoRaw !== undefined) {
    const lower = ativoRaw.toLowerCase();
    if (lower !== 'true' && lower !== 'false') {
      throw new HttpError(400, 'O parâmetro "ativo" deve ser "true" ou "false".');
    }
    conditions.push({ ativo: lower === 'true' });
  }

  // 1b. Igualdade opcional por categoriaId
  const categoriaIdRaw = readScalarParam(query, 'categoriaId');
  if (categoriaIdRaw !== undefined) {
    if (!mongoose.Types.ObjectId.isValid(categoriaIdRaw)) {
      throw new HttpError(400, 'O parâmetro "categoriaId" não é um ObjectId válido.');
    }
    conditions.push({ categoriaId: new mongoose.Types.ObjectId(categoriaIdRaw) });
  }

  // 2. Comparação: estoqueMax ($lte)
  const estoqueMaxRaw = readScalarParam(query, 'estoqueMax');
  if (estoqueMaxRaw !== undefined) {
    const estoqueMax = parseNonNegativeNumber(estoqueMaxRaw, 'estoqueMax');
    conditions.push({ estoque: { $lte: estoqueMax } });
  }

  // 3. Intervalo: precoMin ($gte) e precoMax ($lte)
  const precoMinRaw = readScalarParam(query, 'precoMin');
  const precoMaxRaw = readScalarParam(query, 'precoMax');
  if (precoMinRaw !== undefined || precoMaxRaw !== undefined) {
    const priceRange: { $gte?: number; $lte?: number } = {};
    if (precoMinRaw !== undefined) {
      priceRange.$gte = parseNonNegativeNumber(precoMinRaw, 'precoMin');
    }
    if (precoMaxRaw !== undefined) {
      priceRange.$lte = parseNonNegativeNumber(precoMaxRaw, 'precoMax');
    }
    if (
      priceRange.$gte !== undefined &&
      priceRange.$lte !== undefined &&
      priceRange.$gte > priceRange.$lte
    ) {
      throw new HttpError(400, 'O parâmetro "precoMin" não pode ser maior que "precoMax".');
    }
    conditions.push({ preco: priceRange });
  }

  // 4. Regex escapada e limitada em tamanho: termo
  const termoRaw = readScalarParam(query, 'termo');
  if (termoRaw !== undefined) {
    if (termoRaw.length > MAX_SEARCH_TERM_LENGTH) {
      throw new HttpError(
        400,
        `O parâmetro "termo" deve ter no máximo ${MAX_SEARCH_TERM_LENGTH} caracteres.`,
      );
    }
    const escapedTerm = escapeRegex(termoRaw);
    conditions.push({
      $or: [
        { nome: { $regex: escapedTerm, $options: 'i' } },
        { descricao: { $regex: escapedTerm, $options: 'i' } },
      ],
    });
  }

  // 5. Existência ($exists): somenteComDescricao
  const somenteComDescricaoRaw = readScalarParam(query, 'somenteComDescricao');
  if (somenteComDescricaoRaw !== undefined) {
    const lower = somenteComDescricaoRaw.toLowerCase();
    if (lower !== 'true' && lower !== 'false') {
      throw new HttpError(400, 'O parâmetro "somenteComDescricao" deve ser "true" ou "false".');
    }
    if (lower === 'true') {
      conditions.push({ descricao: { $exists: true, $nin: [null, ''] } });
    } else {
      conditions.push({
        $or: [{ descricao: { $exists: false } }, { descricao: null }, { descricao: '' }],
      });
    }
  }

  // 6. Operadores lógicos: modo ("e"/"and" -> $and por padrão; "ou"/"or" -> $or)
  const modoRaw = readScalarParam(query, 'modo');
  let logicalOperator: '$and' | '$or' = '$and';
  if (modoRaw !== undefined) {
    const lower = modoRaw.toLowerCase();
    if (lower === 'ou' || lower === 'or') {
      logicalOperator = '$or';
    } else if (lower === 'e' || lower === 'and') {
      logicalOperator = '$and';
    } else {
      throw new HttpError(400, 'O parâmetro "modo" deve ser "e" (padrão) ou "ou".');
    }
  }

  if (conditions.length === 0) {
    return {};
  }

  if (conditions.length === 1) {
    return conditions[0];
  }

  return { [logicalOperator]: conditions };
}
