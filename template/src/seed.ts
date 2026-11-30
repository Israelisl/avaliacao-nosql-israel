import mongoose from 'mongoose';
import { env } from './config/env';
import { Category } from './models/category.model';
import { Product } from './models/product.model';

// Dados fictícios para a avaliação. Executar somente em banco de teste.
async function seed(): Promise<void> {
  await mongoose.connect(env.MONGODB_URI);
  await Product.deleteMany({});
  await Category.deleteMany({});
  const categories = await Category.insertMany([
    { nome: 'Informática', descricao: 'Produtos de informática' },
    { nome: 'Periféricos', descricao: 'Acessórios e periféricos' },
    { nome: 'Áudio', descricao: 'Produtos de áudio' },
    { nome: 'Armazenamento', descricao: 'Dispositivos de armazenamento' },
  ]);
  await Product.insertMany([
    { nome: 'Notebook Pro', descricao: 'Notebook para trabalho', preco: 4200, estoque: 8, ativo: true, categoriaId: categories[0]._id, tags: ['computador', 'trabalho'] },
    { nome: 'Notebook Compacto', descricao: 'Notebook leve', preco: 3100, estoque: 5, ativo: true, categoriaId: categories[0]._id, tags: ['computador'] },
    { nome: 'Mouse Óptico', descricao: 'Mouse USB', preco: 65, estoque: 40, ativo: true, categoriaId: categories[1]._id, tags: ['usb'] },
    { nome: 'Teclado Mecânico', descricao: 'Teclado ABNT2', preco: 280, estoque: 12, ativo: true, categoriaId: categories[1]._id, tags: ['teclado'] },
    { nome: 'Headset USB', descricao: 'Fone com microfone', preco: 190, estoque: 15, ativo: true, categoriaId: categories[2]._id, tags: ['fone'] },
    { nome: 'Caixa Bluetooth', descricao: 'Caixa portátil', preco: 230, estoque: 9, ativo: false, categoriaId: categories[2]._id, tags: ['bluetooth'] },
    { nome: 'SSD 1TB', descricao: 'Unidade de estado sólido', preco: 520, estoque: 20, ativo: true, categoriaId: categories[3]._id, tags: ['ssd'] },
    { nome: 'Pen Drive 64GB', descricao: 'Armazenamento USB', preco: 45, estoque: 60, ativo: true, categoriaId: categories[3]._id, tags: ['usb'] },
  ]);
  console.log('Dados de teste inseridos.');
  await mongoose.disconnect();
}
seed().catch(async () => {
  console.error('Falha ao inserir dados de teste.');
  await mongoose.disconnect();
  process.exit(1);
});
