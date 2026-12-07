/**
 * ZettBOT Apps Script Assistant - Zettbos Theme
 * Setup Database & Safe Migrate System
 * File: setup.gs
 */

function setupDatabase() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var timeZone = 'Asia/Jakarta';
  
  // 1. Setup Sheet PENGAMPRAHAN
  var sheetPengamprahanName = 'PENGAMPRAHAN';
  var sheetPengamprahan = ss.getSheetByName(sheetPengamprahanName);
  var headersPengamprahan = [
    'ID_Pengamprahan',
    'Nama_Pengaju',
    'NIP_NIK',
    'Mapel',
    'Kelas',
    'Tanggal_Pakai',
    'Jam_Mulai',
    'Jam_Selesai',
    'Lokasi_Papan',
    'Keterangan',
    'Status',
    'Catatan_Admin',
    'Created_At'
  ];

  if (!sheetPengamprahan) {
    sheetPengamprahan = ss.insertSheet(sheetPengamprahanName);
    sheetPengamprahan.appendRow(headersPengamprahan);
  } else {
    // Safe Migrate: Hanya perbarui header jika ada penambahan tanpa merusak data
    var existingHeaders = sheetPengamprahan.getRange(1, 1, 1, sheetPengamprahan.getLastColumn()).getValues()[0];
    if (existingHeaders.length < headersPengamprahan.length) {
      sheetPengamprahan.getRange(1, 1, 1, headersPengamprahan.length).setValues([headersPengamprahan]);
    }
  }

  // 2. Setup Sheet LOKASI_PAPAN
  var sheetLokasiName = 'LOKASI_PAPAN';
  var sheetLokasi = ss.getSheetByName(sheetLokasiName);
  var headersLokasi = ['ID_Lokasi', 'Nama_Ruangan', 'Kapasitas', 'Keterangan'];

  if (!sheetLokasi) {
    sheetLokasi = ss.insertSheet(sheetLokasiName);
    sheetLokasi.appendRow(headersLokasi);
    // Master data awal lokasi papan interaktif
    var defaultLokasi = [
      ['LOK-01', 'Lab Komputer 1 (Lantai 2)', '36 Siswa', 'Papan Interaktif Smartboard 75 inch'],
      ['LOK-02', 'Lab Multimedia (Lantai 1)', '40 Siswa', 'Papan Interaktif Interactive Display 86 inch'],
      ['LOK-03', 'Ruang Kelas XII MIPA 1', '36 Siswa', 'Papan Interaktif Touchscreen 65 inch'],
      ['LOK-04', 'Ruang Kelas XI IPS 2', '36 Siswa', 'Papan Interaktif Touchscreen 65 inch'],
      ['LOK-05', 'Ruang Pertemuan / Aula Micro', '60 Siswa', 'Papan Interaktif Dual Display 86 inch']
    ];
    sheetLokasi.getRange(2, 1, defaultLokasi.length, headersLokasi.length).setValues(defaultLokasi);
  }

  // 3. Populate Dummy Data Realistis (Hanya jika sheet pengamprahan kosong)
  if (sheetPengamprahan.getLastRow() <= 1) {
    var todayStr = Utilities.formatDate(new Date(), timeZone, 'yyyyMMdd');
    var todayFormatted = Utilities.formatDate(new Date(), timeZone, 'dd/MM/yyyy');
    
    var dummyData = [
      [
        'AMP-' + todayStr + '-0001',
        'I Made Suardana, S.Pd.',
        '198503122010011008',
        'Fisika',
        'XII MIPA 1',
        todayFormatted,
        '08:00',
        '09:30',
        'Lab Komputer 1 (Lantai 2)',
        'Simulasi Laboratorium Virtual PhET Pembiasan Cahaya',
        'Disetujui',
        'Disetujui untuk kegiatan lab',
        Utilities.formatDate(new Date(), timeZone, 'dd/MM/yyyy HH:mm:ss')
      ],
      [
        'AMP-' + todayStr + '-0002',
        'Ni Putu Ayu Wandira, M.Pd.',
        '199007212015022003',
        'Bahasa Inggris',
        'XI MIPA 3',
        todayFormatted,
        '10:00',
        '11:30',
        'Lab Multimedia (Lantai 1)',
        'Interactive Quiz & Listening Comprehension Activity',
        'Pending',
        '',
        Utilities.formatDate(new Date(), timeZone, 'dd/MM/yyyy HH:mm:ss')
      ],
      [
        'AMP-' + todayStr + '-0003',
        'Drs. Ketut Wijaya',
        '197804152003121004',
        'Matematika Wajib',
        'X 2',
        todayFormatted,
        '13:00',
        '14:30',
        'Lab Komputer 1 (Lantai 2)',
        'Visualisasi Grafik Geogebra 3D',
        'Pending',
        '',
        Utilities.formatDate(new Date(), timeZone, 'dd/MM/yyyy HH:mm:ss')
      ],
      [
        'AMP-' + todayStr + '-0004',
        'Gede Bayu Permana, S.Kom.',
        '199401102022031002',
        'Informatika',
        'X 1',
        todayFormatted,
        '08:00',
        '09:30',
        'Lab Multimedia (Lantai 1)',
        'Praktikum UI/UX Design Figma Interactive Display',
        'Dibatalkan',
        'Dibatalkan oleh pengaju (ada rapat)',
        Utilities.formatDate(new Date(), timeZone, 'dd/MM/yyyy HH:mm:ss')
      ]
    ];
    
    sheetPengamprahan.getRange(2, 1, dummyData.length, headersPengamprahan.length).setValues(dummyData);
  }
  
  SpreadsheetApp.flush();
  return "Database Setup & Safe Migrate SMAN 1 Banjar Berhasil Diproses!";
}