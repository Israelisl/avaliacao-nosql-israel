import mongoose, { FilterQuery } from 'mongoose';
import { Category } from '../models/category.model';
import { Product } from '../models/product.model';
import { HttpError } from '../utils/http-error';
import { parsePagination } from '../utils/pagination';
import { buildProductFilter as buildSafeProductFilter } from '../utils/query-builders';

const ALLOWED_CREATE_FIELDS = new Set([
  'nome',
  'descricao',
  'preco',
  'estoque',
  'ativo',
  'categoriaId',
  'tags',
]);

const ALLOWED_UPDATE_FIELDS = new Set([
  'nome',
  'descricao',
  'preco',
  'ativo',
  'tags',
  'categoriaId',
  'estoqueDelta',
]);

function assertPlainObject(data: unknown): asserts data is Record<string, unknown> {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new HttpError(400, 'O corpo da requisição deve ser um objeto JSON válido.');
  }
}

function assertValidObjectId(id: string, label = 'ID'): void {
  if (typeof id !== 'string' || !mongoose.Types.ObjectId.isValid(id)) {
    throw new HttpError(400, `${label} inválido.`);
  }
}

function parseTags(rawTags: unknown): string[] {
  if (!Array.isArray(rawTags)) {
    throw new HttpError(400, 'O campo "tags" deve ser um array de strings.');
  }
  const normalized: string[] = [];
  for (const tag of rawTags) {
    if (typeof tag !== 'string') {
      throw new HttpError(400, 'Todas as tags devem ser strings.');
    }
    const trimmed = tag.trim();
    if (trimmed.length > 0) {
      normalized.push(trimmed);
    }
  }
  return normalized;
}

function validateNome(rawNome: unknown): string {
  if (typeof rawNome !== 'string') {
    throw new HttpError(400, 'O campo "nome" é obrigatório e deve ser uma string.');
  }
  const trimmed = rawNome.trim();
  if (trimmed.length < 2 || trimmed.length > 120) {
    throw new HttpError(400, 'O campo "nome" deve ter entre 2 e 120 caracteres.');
  }
  return trimmed;
}

function validateDescricao(rawDescricao: unknown): string {
  if (typeof rawDescricao !== 'string') {
    throw new HttpError(400, 'O campo "descricao" deve ser uma string.');
  }
  const trimmed = rawDescricao.trim();
  if (trimmed.length > 500) {
    throw new HttpError(400, 'O campo "descricao" deve ter no máximo 500 caracteres.');
  }
  return trimmed;
}

function validatePreco(rawPreco: unknown): number {
  if (typeof rawPreco !== 'number' || !Number.isFinite(rawPreco)) {
    throw new HttpError(400, 'O campo "preco" é obrigatório e deve ser um número válido.');
  }
  if (rawPreco < 0) {
    throw new HttpError(400, 'O preço não pode ser negativo.');
  }
  return rawPreco;
}

function validateEstoque(rawEstoque: unknown): number {
  if (typeof rawEstoque !== 'number' || !Number.isInteger(rawEstoque)) {
    throw new HttpError(400, 'O campo "estoque" é obrigatório e deve ser um número inteiro.');
  }
  if (rawEstoque < 0) {
    throw new HttpError(400, 'O estoque não pode ser negativo.');
  }
  return rawEstoque;
}

async function assertCategoryExists(rawCategoryId: unknown): Promise<string> {
  if (typeof rawCategoryId !== 'string' || !mongoose.Types.ObjectId.isValid(rawCategoryId)) {
    throw new HttpError(400, 'categoriaId inválido.');
  }
  const category = await Category.findById(rawCategoryId).select('_id').lean();
  if (!category) {
    throw new HttpError(404, 'Categoria não encontrada.');
  }
  return rawCategoryId;
}

export async function createProduct(data: Record<string, unknown>) {
  assertPlainObject(data);

  for (const key of Object.keys(data)) {
    if (!ALLOWED_CREATE_FIELDS.has(key) || key.startsWith('$')) {
      throw new HttpError(400, `Campo não permitido na criação: "${key}".`);
    }
  }

  const nome = validateNome(data.nome);
  const preco = validatePreco(data.preco);
  const estoque = validateEstoque(data.estoque);
  const categoriaId = await assertCategoryExists(data.categoriaId);

  const payload: Record<string, unknown> = {
    nome,
    preco,
    estoque,
    categoriaId,
  };

  if (data.descricao !== undefined) {
    payload.descricao = validateDescricao(data.descricao);
  }

  if (data.ativo !== undefined) {
    if (typeof data.ativo !== 'boolean') {
      throw new HttpError(400, 'O campo "ativo" deve ser um valor booleano.');
    }
    payload.ativo = data.ativo;
  }

  if (data.tags !== undefined) {
    payload.tags = parseTags(data.tags);
  }

  return Product.create(payload);
}

export async function getProductById(id: string) {
  assertValidObjectId(id, 'ID do produto');

  const product = await Product.findById(id).populate('categoriaId', 'nome descricao ativa');
  if (!product) {
    throw new HttpError(404, 'Produto não encontrado.');
  }

  return product;
}

export function buildProductFilter(query: Record<string, unknown>): FilterQuery<unknown> {
  return buildSafeProductFilter(query);
}

export async function updateProduct(id: string, data: Record<string, unknown>) {
  assertValidObjectId(id, 'ID do produto');
  assertPlainObject(data);

  for (const key of Object.keys(data)) {
    if (!ALLOWED_UPDATE_FIELDS.has(key) || key.startsWith('$')) {
      throw new HttpError(400, `Campo não permitido para atualização: "${key}".`);
    }
  }

  const setFields: Record<string, unknown> = {};

  if (data.nome !== undefined) {
    setFields.nome = validateNome(data.nome);
  }
  if (data.descricao !== undefined) {
    setFields.descricao = validateDescricao(data.descricao);
  }
  if (data.preco !== undefined) {
    setFields.preco = validatePreco(data.preco);
  }
  if (data.ativo !== undefined) {
    if (typeof data.ativo !== 'boolean') {
      throw new HttpError(400, 'O campo "ativo" deve ser um valor booleano.');
    }
    setFields.ativo = data.ativo;
  }
  if (data.tags !== undefined) {
    setFields.tags = parseTags(data.tags);
  }
  if (data.categoriaId !== undefined) {
    setFields.categoriaId = await assertCategoryExists(data.categoriaId);
  }

  let estoqueDelta: number | undefined;
  if (data.estoqueDelta !== undefined) {
    if (typeof data.estoqueDelta !== 'number' || !Number.isInteger(data.estoqueDelta)) {
      throw new HttpError(400, 'O campo "estoqueDelta" deve ser um número inteiro.');
    }
    estoqueDelta = data.estoqueDelta;
  }

  if (Object.keys(setFields).length === 0 && estoqueDelta === undefined) {
    throw new HttpError(400, 'Informe ao menos um campo válido para atualização.');
  }

  const updateOps: Record<string, unknown> = {};
  if (Object.keys(setFields).length > 0) {
    updateOps.$set = setFields;
  }
  if (estoqueDelta !== undefined) {
    updateOps.$inc = { estoque: estoqueDelta };
  }

  let updated;
  if (estoqueDelta !== undefined && estoqueDelta < 0) {
    const existing = await Product.findById(id).select('estoque').lean();
    if (!existing) {
      throw new HttpError(404, 'Produto não encontrado.');
    }
    if (existing.estoque + estoqueDelta < 0) {
      throw new HttpError(400, 'Estoque insuficiente: o estoque resultante não pode ser negativo.');
    }

    // Atualização atômica condicionada para evitar estoque negativo em requisições concorrentes.
    updated = await Product.findOneAndUpdate(
      { _id: id, estoque: { $gte: Math.abs(estoqueDelta) } },
      updateOps,
      { new: true, runValidators: true },
    ).populate('categoriaId', 'nome descricao ativa');

    if (!updated) {
      throw new HttpError(400, 'Estoque insuficiente: o estoque resultante não pode ser negativo.');
    }
  } else {
    updated = await Product.findByIdAndUpdate(id, updateOps, {
      new: true,
      runValidators: true,
    }).populate('categoriaId', 'nome descricao ativa');

    if (!updated) {
      throw new HttpError(404, 'Produto não encontrado.');
    }
  }

  return updated;
}

export async function deleteProduct(id: string) {
  assertValidObjectId(id, 'ID do produto');

  // Soft delete (desativação lógica): preserva o documento para histórico e auditoria.
  const deactivated = await Product.findByIdAndUpdate(
    id,
    { $set: { ativo: false } },
    { new: true, runValidators: true },
  );

  if (!deactivated) {
    throw new HttpError(404, 'Produto não encontrado.');
  }

  return {
    mensagem: 'Produto desativado com sucesso.',
    produto: deactivated,
  };
}

export async function listProducts(query: Record<string, unknown>) {
  const filter = buildProductFilter(query);
  const { page, limit, skip, sort } = parsePagination(query.page, query.limit);

  const [items, total] = await Promise.all([
    Product.find(filter)
      .populate('categoriaId', 'nome')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    items,
    page,
    limit,
    total,
    totalPages,
  };
}

export async function stockByCategory() {
  return Product.aggregate([
    { $match: { ativo: true } },
    {
      $group: {
        _id: '$categoriaId',
        quantidadeProdutos: { $sum: 1 },
        totalUnidadesEstoque: { $sum: '$estoque' },
        valorTotalEstoque: { $sum: { $multiply: ['$preco', '$estoque'] } },
      },
    },
    {
      $lookup: {
        from: 'categories',
        localField: '_id',
        foreignField: '_id',
        as: 'categoria',
      },
    },
    {
      $unwind: {
        path: '$categoria',
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $project: {
        _id: 0,
        categoriaId: '$_id',
        categoriaNome: { $ifNull: ['$categoria.nome', 'Sem categoria'] },
        quantidadeProdutos: 1,
        totalUnidadesEstoque: 1,
        valorTotalEstoque: { $round: ['$valorTotalEstoque', 2] },
      },
    },
    { $sort: { valorTotalEstoque: -1, categoriaNome: 1 } },
  ]);
}
