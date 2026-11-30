import { Schema, model } from 'mongoose';

// Schema de Produto com validações de domínio, normalização e referência para Category (referencing).
const productSchema = new Schema(
  {
    nome: {
      type: String,
      required: [true, 'O nome do produto é obrigatório.'],
      trim: true,
      minlength: [2, 'O nome do produto deve ter pelo menos 2 caracteres.'],
      maxlength: [120, 'O nome do produto deve ter no máximo 120 caracteres.'],
    },
    descricao: {
      type: String,
      trim: true,
      maxlength: [500, 'A descrição deve ter no máximo 500 caracteres.'],
    },
    preco: {
      type: Number,
      required: [true, 'O preço do produto é obrigatório.'],
      min: [0, 'O preço não pode ser negativo.'],
    },
    estoque: {
      type: Number,
      required: [true, 'A quantidade em estoque é obrigatória.'],
      default: 0,
      min: [0, 'O estoque não pode ser negativo.'],
      validate: {
        validator: Number.isInteger,
        message: 'O estoque deve ser um número inteiro.',
      },
    },
    ativo: {
      type: Boolean,
      default: true,
    },
    categoriaId: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'A categoria do produto é obrigatória.'],
    },
    tags: [{ type: String, trim: true }],
  },
  { timestamps: true },
);

// Índice composto para consultas frequentes por categoria e situação (ativo/inativo).
productSchema.index({ categoriaId: 1, ativo: 1 });
// Índice composto para consultas por situação e faixa de preço (ex.: filtros ativo + precoMin/precoMax).
productSchema.index({ ativo: 1, preco: 1 });
// Índice composto para suportar a ordenação estável padrão na paginação.
productSchema.index({ createdAt: -1, _id: -1 });

export const Product = model('Product', productSchema);
