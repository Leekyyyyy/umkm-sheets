// Single source of truth for templates + site pages.
// mayarUrl: paste the Mayar checkout link after the guardian creates the product. Empty = page shows "Segera hadir".
export const products = [
  {
    slug: 'warung',
    name: 'Pembukuan Warung & Toko Kelontong',
    short: 'Catat jualan & belanja warung dari HP, laba bulanan langsung kelihatan.',
    price: 49000,
    mayarUrl: '',
    income: ['Penjualan sembako', 'Penjualan rokok', 'Penjualan minuman', 'Penjualan jajanan', 'Pulsa & token listrik', 'Pemasukan lain'],
    expense: ['Belanja stok barang', 'Sewa tempat', 'Listrik & air', 'Gaji penjaga', 'Plastik & kemasan', 'Transport kulakan', 'Pengeluaran lain'],
    hpp: {
      title: 'Hitung Margin Barang',
      unit: 'barang',
      // name, harga beli per unit (Rp)
      items: [['Contoh: Mie instan (per bungkus)', 2900], ['Contoh: Air mineral 600ml', 2500], ['Contoh: Gula 1kg', 16500]],
      marginDefault: 0.15,
    },
  },
  {
    slug: 'laundry',
    name: 'Pembukuan Laundry Kiloan',
    short: 'Hitung omzet per kg, biaya deterjen & listrik, dan laba bersih laundry tiap bulan.',
    price: 49000,
    mayarUrl: '',
    income: ['Cuci kering setrika (kg)', 'Cuci kering (kg)', 'Setrika saja (kg)', 'Satuan (bed cover, jas, dll)', 'Express', 'Pemasukan lain'],
    expense: ['Deterjen & pewangi', 'Listrik', 'Air / PDAM', 'Gas setrika', 'Plastik & label', 'Gaji karyawan', 'Servis mesin', 'Sewa tempat', 'Pengeluaran lain'],
    hpp: {
      title: 'Hitung HPP per Kg',
      unit: 'kg',
      // name, biaya per kg (Rp)
      items: [['Deterjen + pewangi per kg', 900], ['Listrik mesin cuci + pengering per kg', 1200], ['Air per kg', 300], ['Plastik + label per kg', 250], ['Gas / listrik setrika per kg', 400]],
      marginDefault: 0.4,
    },
  },
  {
    slug: 'catering',
    name: 'Pembukuan Catering Rumahan',
    short: 'Hitung HPP per porsi, harga jual aman, dan laba catering per bulan.',
    price: 49000,
    mayarUrl: '',
    income: ['Pesanan nasi kotak', 'Pesanan tumpeng / prasmanan', 'Langganan harian', 'Snack box', 'DP pesanan', 'Pemasukan lain'],
    expense: ['Bahan makanan', 'Bumbu & minyak', 'Gas', 'Kemasan & mika', 'Ongkir / bensin', 'Upah masak / bantu', 'Peralatan', 'Pengeluaran lain'],
    hpp: {
      title: 'Hitung HPP per Porsi',
      unit: 'porsi',
      // name, biaya per porsi (Rp)
      items: [['Nasi per porsi', 2000], ['Lauk utama (ayam/daging)', 7000], ['Sayur', 1500], ['Sambal + kerupuk', 1000], ['Kotak + sendok + tisu', 1800], ['Gas & minyak per porsi', 700]],
      marginDefault: 0.35,
    },
  },
];

// Fill after accounts exist. Empty values are skipped in the HTML.
export const site = {
  url: 'https://umkm-sheets.pages.dev',
  name: 'UMKM Sheets',
  goatcounter: '', // e.g. 'umkmsheets' -> https://umkmsheets.goatcounter.com
  supportEmail: '', // guardian's support inbox
};

export const rupiah = (n) => 'Rp' + Math.round(n).toLocaleString('id-ID');
