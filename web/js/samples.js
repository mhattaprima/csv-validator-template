(function (root) {
    'use strict';

    const ns = (root.CsvValidator = root.CsvValidator || {});

    ns.samples = {
        peserta_turnamen: {
            filename: 'peserta.csv',
            title: 'Laporan Validasi Pendaftaran Turnamen',
            delimiter: ',',
            encoding: 'utf-8',
            strict_columns: false,
            csv: [
                'nama,email,umur,kategori,no_hp,tanggal_daftar',
                'Budi Santoso,budi@sekolah.test,17,MLBB,081234567890,2026-12-10',
                'Siti Aminah,siti@sekolah.test,16,Valorant,081298765432,2026-12-11',
                'Raka Pratama,raka-salah-email,17,Fustal,081355556666,2026-12-12',
                ',kosong@sekolah.test,18,Futsal,081411112222,2026-12-12',
                'Dina Putri,budi@sekolah.test,16,MLBB,081522223333,2026-12-13',
                'Andi Wijaya,andi@sekolah.test,99,Valorant,081633334444,2026-12-14',
                'Rina Sari,rina@sekolah.test,17,Futsal,abc123,2026/12/15',
                'Fajar Nugroho,fajar@sekolah.test,18,MLBB,081744445555,2026-12-16',
            ].join('\n'),
            rules: {
                nama: { required: true, min_length: 2, max_length: 80 },
                email: { required: true, format: 'email', unique: true },
                umur: { required: true, type: 'integer', min: 12, max: 25 },
                kategori: { required: true, allowed: ['MLBB', 'Valorant', 'Futsal', 'Badminton'] },
                no_hp: { required: false, format: 'phone' },
                tanggal_daftar: { required: true, format: 'date' },
            },
        },
        penjualan_bazar: {
            filename: 'penjualan.csv',
            title: 'Laporan Validasi Penjualan Bazar Kelas',
            delimiter: ',',
            encoding: 'utf-8',
            strict_columns: false,
            csv: [
                'kode_transaksi,produk,qty,harga_satuan,metode_bayar,tanggal',
                'BZ-001,Es Teh Jumbo,4,5000,QRIS,2026-12-20',
                'BZ-002,Mie Goreng Spesial,2,12000,Tunai,2026-12-20',
                'BZ-003,Risol Mayo,dua,3500,QRIS,2026-12-20',
                'BZ-004,Dimsum Ayam,3,-5000,Tunai,2026-12-21',
                'BZ-001,Kopi Susu,1,10000,Transfer,2026-12-21',
                'BZ-006,Roti Bakar,2,8000,QRIS,21-12-2026',
                'BZ-007,Es Jeruk,5,6000,Tunai,2026-12-21',
            ].join('\n'),
            rules: {
                kode_transaksi: { required: true, unique: true, regex: '^BZ-\\d{3}$' },
                produk: { required: true },
                qty: { required: true, type: 'integer', min: 1, max: 100 },
                harga_satuan: { required: true, type: 'float', min: 500 },
                metode_bayar: { required: true, allowed: ['QRIS', 'Tunai'] },
                tanggal: { required: true, format: 'date' },
            },
        },
    };
})(typeof window !== 'undefined' ? window : globalThis);
