import { CLIENTS } from '../mocks/data';
import type { AccountPayment, KyteCustomer, KyteProduct, KyteSale } from './model';

/**
 * Dados de exemplo do Kyte, só para o Preview (navegador), onde o Kyte não abre. Nomes e
 * valores parecidos com os prints enviados; telefones fictícios.
 */
const p = (id: string, name: string, price: number, stock: number | null = null): KyteProduct => ({
  id,
  name,
  price,
  stock,
  image: '',
  code: '',
  category: '',
});

const products: KyteProduct[] = [
  p('p1', 'Afiação', 50),
  p('p2', 'Álcool gel', 0, 12),
  p('p3', 'Alisante Americano', 80, 6),
  p('p4', 'Alisante Premium', 85, 9),
  p('p5', 'Aloka café', 135, 2),
  p('p6', 'Avental', 50, 15),
  p('p7', 'Fixador', 18, 40),
  p('p8', 'Lâmina Inox', 12, 120),
  p('p9', 'Máscara Capilar', 45, 8),
  p('p10', 'Óleo de Barba', 35, 14),
  p('p11', 'Pomada DANONINHO 150 gm', 7, 60),
  p('p12', 'Shaving', 40, 20),
];

const c = (
  id: string,
  name: string,
  phone: string,
  balance: number | null,
  address = '',
  district = '',
): KyteCustomer => ({
  id,
  name,
  phone,
  email: '',
  address,
  complement: '',
  district,
  city: 'São Paulo',
  balance,
});

const customers: KyteCustomer[] = [
  c('c1', 'Barbearia Deny', '', 0, 'Rua das Flores, 120', 'Jd. Selma'),
  c('c2', 'Roger/Marquinhos Vila Clara', '11 90000-0001', 0, 'Av. Vila Clara, 400', 'Vila Clara'),
  c('c3', 'Adão Barb. Jd. Selma', '', -350, 'Rua Selma, 88', 'Jd. Selma'),
  c('c4', 'Adilsom/ Dona Bimba', '', 0, 'Rua Dona Bimba, 750', 'Jd. Orly'),
  c('c5', 'Adison Barbeiro ( Rua Dona Bimba 750)', '', -1200, 'Rua Dona Bimba, 750', 'Jd. Orly'),
  c('c6', 'Adriana Distribuidora SBC', '', -3050, 'Av. Kennedy, 1000', 'São Bernardo'),
  c('c7', 'Adriano', '', 0, '', ''),
  c('c8', 'Edson Barbeiro Jd. Orly', '11 90000-0002', 0, 'Rua Orly, 33', 'Jd. Orly'),
  // Exemplo da comunicação financeira (fictício): devia R$ 100 e comprou R$ 50 hoje.
  c('c9', 'Claudio Barbeiro', '11 90000-0003', -150, 'Rua Exemplo, 10', 'Vila Clara'),
  // Situação do cliente no Mapa (fictício): deve R$ 900 em duas vendas parceladas.
  c(
    'c10',
    'Menezes Moda Masculina',
    '(19) 98140-2277',
    -900,
    'Av. Brasil, 3380',
    'Jardim Chapadão',
  ),
  c('c11', 'Ateliê Prado', '(19) 99655-0193', -480, '', ''),
  c('c12', 'Boutique Albuquerque', '(19) 99812-4410', 0, '', ''),
];

const day = 86_400_000;
const at = (daysAgo: number, h: number, m: number) => {
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.getTime() - daysAgo * day;
};
const s = (
  number: number,
  date: number,
  total: number,
  customer: string,
  items: [string, number, number][],
  payment = 'Dinheiro',
): KyteSale => ({
  id: `s${number}`,
  number: String(number),
  date,
  total,
  payment,
  seller: 'Raul',
  canceled: false,
  customer: { name: customer, phone: '', district: '' },
  items: items.map(([name, qty, unit]) => ({ name, qty, unitPrice: unit, total: qty * unit })),
});

const sales: KyteSale[] = [
  // Diferencial (fictício): o Claudio paga R$ 16 no Fixador (cadastro R$ 18) e R$ 5,50 na
  // Pomada (cadastro R$ 7); a Lâmina sai pelo preço do cadastro.
  s(
    14160,
    at(0, 10, 12),
    50,
    'Claudio Barbeiro',
    [
      ['Fixador', 1, 16],
      ['Lâmina Inox', 1, 12],
      ['Pomada DANONINHO 150 gm', 4, 5.5],
    ],
    'Venda Fiado',
  ),
  // Conta do Claudio (fictício): fiado de R$ 150, recebimento de R$ 50 e o fiado de hoje.
  s(
    14120,
    at(9, 15, 40),
    150,
    'Claudio Barbeiro',
    [
      ['Shaving', 2, 40],
      ['Óleo de Barba', 2, 35],
    ],
    'Venda Fiado',
  ),
  s(14159, at(1, 21, 50), 160, 'Edson Barbeiro Jd. Orly', [
    ['Alisante Premium', 1, 90],
    ['Pomada DANONINHO 150 gm', 10, 7],
  ]),
  s(14158, at(1, 21, 39), 184, 'Alex Barb Jd Selma', [
    ['Shaving', 1, 40],
    ['Fixador', 2, 18],
    ['Lâmina Inox', 2, 54],
  ]),
  s(
    14157,
    at(1, 21, 32),
    590,
    'K Ribeiro Vl Missionária',
    [
      ['Manutenção máquina', 1, 120],
      ['Máscara Capilar', 1, 45],
      ['Manutenção tesoura', 1, 90],
      ['Óleo de Barba', 5, 35],
      ['Alisante Americano', 2, 80],
    ],
    'Pix',
  ),
  s(14156, at(1, 21, 1), 40, 'Perecles Barbeiro', [['Shaving', 1, 40]]),
  s(14155, at(1, 20, 19), 113, 'Barbearia Deny', [
    ['Fixador', 1, 18],
    ['Lâmina Inox', 1, 12],
    ['Alisante Premium', 1, 83],
  ]),
  s(14149, at(8, 15, 40), 22, 'Claudio Barbeiro', [['Pomada DANONINHO 150 gm', 4, 5.5]]),
  s(14150, at(3, 16, 5), 270, 'Adriana Distribuidora SBC', [['Aloka café', 2, 135]], 'Cartão'),
  // Situação (fictício): o Menezes deve 600 de uma venda em 3x e 300 de outra em 2x (paga a 1ª).
  {
    ...s(
      14161,
      at(5, 14, 20),
      600,
      'Menezes Moda Masculina',
      [
        ['Camiseta Básica Algodão', 12, 30],
        ['Calça Jeans Slim', 4, 60],
      ],
      'Venda Fiado',
    ),
    note: 'Parcelado em 3x de R$ 200,00\n1ª parcela: 10/12\n2ª parcela: 10/01\n3ª parcela: 10/02',
  },
  {
    ...s(
      14140,
      at(20, 11, 5),
      450,
      'Menezes Moda Masculina',
      [['Blusa Canelada', 10, 45]],
      'Venda Fiado',
    ),
    note: '2x de R$ 225,00. 1ª paga em 20/11, 2ª vence em 20/12',
  },
  s(14141, at(16, 9, 40), 480, 'Ateliê Prado', [['Vestido Midi Linho', 4, 120]], 'Venda Fiado'),
];

/**
 * Vendas de exemplo dos clientes do Mapa (fictícios), para o Histórico do cartão de destino no
 * Preview: saem das compras de exemplo de cada cliente, com os itens do pedido dele.
 */
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const money = (t: string) => Number(t.replace(/[^\d,]/g, '').replace(',', '.')) || 0;
function mockDate(label: string, h: number): number {
  const [dd, mon] = label.split(' ');
  const now = new Date();
  const d = new Date(now.getFullYear(), Math.max(0, MONTHS.indexOf(mon ?? '')), Number(dd) || 1, h);
  if (d.getTime() > now.getTime()) d.setFullYear(d.getFullYear() - 1);
  return d.getTime();
}
let seq = 13900;
const clientSales: KyteSale[] = CLIENTS.flatMap((cl) =>
  cl.purchases.map((pu, i): KyteSale => {
    const lines = cl.order.map((o) => {
      const m = /^(\d+)x\s+(.+)$/.exec(o);
      return { qty: Number(m?.[1] ?? 1), name: m?.[2] ?? o };
    });
    const total = money(pu.total);
    const units = lines.reduce((n, l) => n + l.qty, 0) || 1;
    const unit = Math.round((total / units) * 100) / 100;
    let rest = total;
    const items = lines.map((l, k) => {
      const t = k === lines.length - 1 ? Math.round(rest * 100) / 100 : unit * l.qty;
      rest -= t;
      return { name: l.name, qty: l.qty, unitPrice: unit, total: t };
    });
    seq += 1;
    return {
      id: `m${cl.id}-${i}`,
      number: String(seq),
      date: mockDate(pu.date, 10 + ((i * 3) % 7)),
      total,
      payment: ['Pix', 'Cartão', 'Dinheiro'][i % 3] ?? 'Pix',
      seller: 'Raul',
      canceled: false,
      customer: {
        name: cl.tradeName,
        phone: cl.phone,
        district: cl.district.split(' · ')[0] ?? '',
      },
      items,
    };
  }),
);

/**
 * Compras antigas de exemplo (fictícias) de cada cliente do Mapa, para a aba VENDAS da ficha
 * mostrar um histórico de anos, como no Kyte: uma a cada ~5 semanas, desde ~2 anos atrás.
 */
const PAYS = ['Dinheiro', 'Pix', 'Cartão de crédito', 'Cartão de débito', 'Venda Fiado'];
const olderSales: KyteSale[] = CLIENTS.flatMap((cl, ci) => {
  const lines = cl.order.map((o) => {
    const m = /^(\d+)x\s+(.+)$/.exec(o);
    return { qty: Number(m?.[1] ?? 1), name: m?.[2] ?? o };
  });
  return Array.from({ length: 16 }, (_, i): KyteSale => {
    const day = 45 + i * 36 + ((ci * 7 + i * 3) % 9);
    const d = new Date();
    d.setDate(d.getDate() - day);
    d.setHours(9 + ((i + ci) % 9), (i * 17 + ci * 11) % 60, 0, 0);
    // Às vezes só parte do pedido de costume, com quantidades um pouco diferentes.
    const pick = lines.filter((_, k) => (k + i) % 3 !== 2 || lines.length === 1);
    const items = pick.map((l, k) => {
      const qty = Math.max(1, l.qty + ((i + k) % 3) - 1);
      const unit = 12 + ((ci * 5 + k * 7) % 9) * 2.5;
      return { name: l.name, qty, unitPrice: unit, total: Math.round(unit * qty * 100) / 100 };
    });
    seq += 1;
    return {
      id: `h${cl.id}-${i}`,
      number: String(seq),
      date: d.getTime(),
      total: Math.round(items.reduce((a, it) => a + (it.total ?? 0), 0) * 100) / 100,
      payment: PAYS[(i + ci) % PAYS.length] ?? 'Dinheiro',
      seller: 'Raul',
      canceled: i === 6,
      customer: {
        name: cl.tradeName,
        phone: cl.phone,
        district: cl.district.split(' · ')[0] ?? '',
      },
      items,
    };
  });
});

/** Histórico antigo (fictício) dos clientes da carteira do Kyte, com os produtos de exemplo. */
const kyteOlder: KyteSale[] = customers.slice(0, 8).flatMap((cu, ci) =>
  Array.from({ length: 14 }, (_, i): KyteSale => {
    const d = new Date();
    d.setDate(d.getDate() - (12 + i * 41 + ((ci * 5 + i * 7) % 11)));
    d.setHours(9 + ((i * 2 + ci) % 10), (i * 13 + ci * 7) % 60, 0, 0);
    const n = 1 + ((i + ci) % 3);
    const items = Array.from({ length: n }, (_, k) => {
      const pr = products[(ci * 3 + i * 2 + k * 5) % products.length] ?? products[0];
      const qty = 1 + ((i + k * 2 + ci) % 5);
      const unit = pr?.price || 15;
      return { name: pr?.name ?? 'Item', qty, unitPrice: unit, total: unit * qty };
    });
    seq += 1;
    return {
      id: `k${cu.id}-${i}`,
      number: String(seq),
      date: d.getTime(),
      total: items.reduce((a2, it) => a2 + it.total, 0),
      payment: PAYS[(i * 2 + ci) % PAYS.length] ?? 'Dinheiro',
      seller: 'Raul',
      canceled: i === 9,
      customer: { name: cu.name, phone: cu.phone, district: cu.district ?? '' },
      items,
    };
  }),
);

/** Recebimento de exemplo (fictício) na CONTA do Claudio: devia 150, pagou 50, comprou 50. */
export const SAMPLE_PAYMENTS: AccountPayment[] = [
  { customer: 'Claudio Barbeiro', cents: 5000, method: 'Dinheiro', at: at(4, 9, 30) },
];

export const SAMPLE = {
  product: products,
  customer: customers,
  sale: [...sales, ...clientSales, ...olderSales, ...kyteOlder],
};

export const SAMPLE_STORE = {
  name: 'Brasil Cosméticos',
  header: 'Produtos profissionais e acessórios para barbearias e salões de cabeleireiros',
  footer: 'Fornecendo desde 2006',
  logo: '',
};
