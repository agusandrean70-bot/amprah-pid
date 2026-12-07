// =====================================================================
// Sistem Pengamprahan Papan Interaktif SMAN 1 Banjar (Backend - code.gs)
// =====================================================================

var TZ = 'Asia/Makassar'; // WITA (Bali). Gunakan 'Asia/Jakarta' jika WIB.
var SHEET_PENGAMPRAHAN = 'PENGAMPRAHAN';
var SHEET_LOKASI = 'LOKASI_PAPAN';

var HEADERS_PENGAMPRAHAN = [
  'ID_Pengamprahan', 'Nama_Pengaju', 'NIP_NIK', 'Mapel', 'Kelas',
  'Tanggal_Pakai', 'Jam_Mulai', 'Jam_Selesai', 'Lokasi_Papan',
  'Keterangan', 'Status', 'Catatan_Admin', 'Created_At'
];
var HEADERS_LOKASI = ['ID_Lokasi', 'Nama_Lokasi', 'Kapasitas', 'Spesifikasi'];

var DEFAULT_LOKASI = [
  ['LOC-01', 'Lab Komputer 1 (Lantai 2)', '36 Siswa', 'Papan Smartboard 75 inch'],
  ['LOC-02', 'Lab Multimedia (Lantai 1)', '40 Siswa', 'Interactive Display 86 inch'],
  ['LOC-03', 'Ruang Kelas XII MIPA 1', '36 Siswa', 'Papan Interaktif Touchscreen 65 inch'],
  ['LOC-04', 'Ruang Kelas XI IPS 2', '36 Siswa', 'Papan Interaktif Touchscreen 65 inch'],
  ['LOC-05', 'Ruang Pertemuan / Aula Micro', '60 Siswa', 'Papan Interaktif Dual Display 86 inch']
];

// ---------------------------------------------------------------------
// Web App Entry (Modular Foundation Ready)
// ---------------------------------------------------------------------
function doGet() {
  var template = HtmlService.createTemplateFromFile('index');
  return template.evaluate()
    .setTitle('Sistem Pengamprahan Papan Interaktif SMAN 1 Banjar')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// Helper untuk modular include jika ke depan dipecah menjadi beberapa file HTML
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

// ---------------------------------------------------------------------
// Helper: Inisialisasi Sheet Non-Destruktif (Safe Migrate)
// ---------------------------------------------------------------------
function ensureSheetExists(sheetName, headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    if (sheetName === SHEET_PENGAMPRAHAN) formatPengamprahanSheet(sheet);
    if (sheetName === SHEET_LOKASI) {
      sheet.getRange(2, 1, DEFAULT_LOKASI.length, 4).setValues(DEFAULT_LOKASI);
    }
    SpreadsheetApp.flush();
  } else {
    var firstRow = sheet.getRange(1, 1, 1, headers.length).getDisplayValues()[0];
    if (!firstRow || !firstRow[0]) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
      SpreadsheetApp.flush();
    }
  }
  return sheet;
}

function formatPengamprahanSheet(sheet) {
  sheet.getRange('C:C').setNumberFormat('@');
  sheet.getRange('F:H').setNumberFormat('@');
}

function getPengamprahanSheet() {
  return ensureSheetExists(SHEET_PENGAMPRAHAN, HEADERS_PENGAMPRAHAN);
}

// ---------------------------------------------------------------------
// Helper: Normalisasi Tanggal, Jam & Masking NIP (3 Digit Belakang)
// ---------------------------------------------------------------------
function normDate(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  var s = String(v == null ? '' : v).trim();
  var m;
  if ((m = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/))) {
    return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
  }
  if ((m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/))) {
    return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  }
  return s;
}

function normTime(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'HH:mm');
  var s = String(v == null ? '' : v).trim();
  var m = s.match(/^(\d{1,2})[:.](\d{2})/);
  if (m) return ('0' + m[1]).slice(-2) + ':' + m[2];
  return s;
}

function toMinutes(t) {
  var m = String(t).match(/^(\d{1,2}):(\d{2})$/);
  return m ? parseInt(m[1], 10) * 60 + parseInt(m[2], 10) : NaN;
}

// Hanya menampilkan 3 digit terakhir NIP/NIK agar profesional & aman dari copy-paste
function maskNip(nip) {
  var s = String(nip || '').trim();
  if (!s) return '-';
  if (s.length <= 3) return '•••' + s;
  var last3 = s.slice(-3);
  return '•••••••••••••••' + last3;
}

function getFormattedTimestamp() {
  var today = new Date();
  return Utilities.formatDate(today, 'Asia/Jakarta', 'dd/MM/yyyy HH:mm:ss');
}

// ---------------------------------------------------------------------
// 1. Master Lokasi Papan Interaktif
// ---------------------------------------------------------------------
function getMasterLokasi() {
  try {
    var sheet = ensureSheetExists(SHEET_LOKASI, HEADERS_LOKASI);
    var lastRow = sheet.getLastRow();
    if (lastRow < 1) return [];
    var values = sheet.getRange(1, 1, lastRow, HEADERS_LOKASI.length).getDisplayValues();
    var result = [];
    for (var i = 1; i < values.length; i++) {
      var row = values[i];
      if (!row || (!row[0] && !row[1])) continue;
      result.push({
        id: row[0] || ('LOC-' + i),
        nama: row[1] || row[0] || ('Ruangan ' + i),
        kapasitas: row[2] || '36 Siswa',
        spesifikasi: row[3] || 'Papan Interaktif Digital'
      });
    }
    if (result.length === 0) {
      result = DEFAULT_LOKASI.map(function (r) {
        return { id: r[0], nama: r[1], kapasitas: r[2], spesifikasi: r[3] };
      });
    }
    return result;
  } catch (err) {
    Logger.log('Error getMasterLokasi: ' + err);
    return DEFAULT_LOKASI.map(function (r) {
      return { id: r[0], nama: r[1], kapasitas: r[2], spesifikasi: r[3] };
    });
  }
}

// ---------------------------------------------------------------------
// 2. Generator ID Sekuensial Harian (Reset Setiap Hari)
// ---------------------------------------------------------------------
function generateIDPengamprahan(sheet) {
  var dateStr = Utilities.formatDate(new Date(), TZ, 'yyyyMMdd');
  var prefix = 'AMP-' + dateStr + '-';
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return prefix + '0001';

  var data = sheet.getRange(1, 1, lastRow, 1).getDisplayValues();
  var maxSeq = 0;
  for (var i = 1; i < data.length; i++) {
    var id = String(data[i][0] || '');
    if (id.indexOf(prefix) === 0) {
      var seq = parseInt(id.replace(prefix, ''), 10);
      if (!isNaN(seq) && seq > maxSeq) maxSeq = seq;
    }
  }
  return prefix + ('0000' + (maxSeq + 1)).slice(-4);
}

// ---------------------------------------------------------------------
// 3. Cek Bentrok Jadwal (Mengembalikan Detail Guru yang Bentrok)
// ---------------------------------------------------------------------
function findConflictingSchedule(sheet, tanggal, lokasi, jamMulai, jamSelesai, excludeId) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return null;
  var data = sheet.getRange(1, 1, lastRow, HEADERS_PENGAMPRAHAN.length).getDisplayValues();
  var newStart = toMinutes(jamMulai);
  var newEnd = toMinutes(jamSelesai);

  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (String(row[10]).trim() !== 'Disetujui') continue;
    if (excludeId && String(row[0]) === String(excludeId)) continue;
    if (normDate(row[5]) !== tanggal) continue;
    if (String(row[8]).trim() !== lokasi) continue;

    var eStart = toMinutes(normTime(row[6]));
    var eEnd = toMinutes(normTime(row[7]));
    if (isNaN(eStart) || isNaN(eEnd)) continue;

    if (newStart < eEnd && newEnd > eStart) {
      return {
        ID_Pengamprahan: String(row[0]),
        Nama_Pengaju: String(row[1]),
        Mapel: String(row[3]),
        Kelas: String(row[4]),
        Jam_Mulai: normTime(row[6]),
        Jam_Selesai: normTime(row[7])
      };
    }
  }
  return null;
}

// ---------------------------------------------------------------------
// 4. Submit Pengamprahan Baru
// ---------------------------------------------------------------------
function submitPengamprahan(payload) {
  var lock = LockService.getScriptLock();
  try {
    var p = payload || {};
    var required = ['Nama_Pengaju', 'NIP_NIK', 'Mapel', 'Kelas', 'Tanggal_Pakai',
                    'Jam_Mulai', 'Jam_Selesai', 'Lokasi_Papan', 'Keterangan'];
    for (var k = 0; k < required.length; k++) {
      if (!p[required[k]] || String(p[required[k]]).trim() === '') {
        return { success: false, message: 'Gagal: Semua kolom isian wajib dilengkapi.' };
      }
    }

    var tanggal = normDate(p.Tanggal_Pakai);
    var jamMulai = normTime(p.Jam_Mulai);
    var jamSelesai = normTime(p.Jam_Selesai);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
      return { success: false, message: 'Gagal: Format tanggal penggunaan tidak valid.' };
    }
    if (isNaN(toMinutes(jamMulai)) || isNaN(toMinutes(jamSelesai))) {
      return { success: false, message: 'Gagal: Format jam pelajaran tidak valid.' };
    }
    if (toMinutes(jamSelesai) <= toMinutes(jamMulai)) {
      return { success: false, message: 'Gagal: Jam Selesai harus setelah Jam Mulai.' };
    }
    var today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
    if (tanggal < today) {
      return { success: false, message: 'Gagal: Tanggal penggunaan tidak boleh di masa lalu.' };
    }

    var lokasiValid = getMasterLokasi().some(function (l) { return l.nama === p.Lokasi_Papan; });
    if (!lokasiValid) {
      return { success: false, message: 'Gagal: Lokasi papan interaktif tidak terdaftar.' };
    }

    // LockService mencegah dua guru menyimpan di detik yang sama
    lock.waitLock(20000);

    var sheet = getPengamprahanSheet();
    var conflict = findConflictingSchedule(sheet, tanggal, p.Lokasi_Papan, jamMulai, jamSelesai, null);

    if (conflict) {
      return {
        success: false,
        conflict: true,
        message: 'Maaf, Slot Baru Saja Terisi! Ruangan "' + p.Lokasi_Papan + '" pada jam ' + conflict.Jam_Mulai + ' - ' + conflict.Jam_Selesai + ' sudah terlebih dahulu diamprah oleh ' + conflict.Nama_Pengaju + ' (' + conflict.Mapel + ' - ' + conflict.Kelas + '). Tampilan telah disinkronkan otomatis.'
      };
    }

    var id = generateIDPengamprahan(sheet);
    var todayObj = new Date();
    var createdAt = Utilities.formatDate(todayObj, 'Asia/Jakarta', 'dd/MM/yyyy HH:mm:ss');

    var rowNum = sheet.getLastRow() + 1;
    sheet.getRange(rowNum, 3).setNumberFormat('@');
    sheet.getRange(rowNum, 6, 1, 3).setNumberFormat('@');

    var newRow = [
      id,
      String(p.Nama_Pengaju).trim(),
      String(p.NIP_NIK).trim(),
      String(p.Mapel).trim(),
      String(p.Kelas).trim(),
      tanggal,
      jamMulai,
      jamSelesai,
      p.Lokasi_Papan,
      String(p.Keterangan).trim(),
      'Disetujui',
      'Disetujui otomatis oleh sistem',
      createdAt
    ];

    sheet.getRange(rowNum, 1, 1, HEADERS_PENGAMPRAHAN.length).setValues([newRow]);
    SpreadsheetApp.flush();

    return {
      success: true,
      message: 'Pengamprahan berhasil dan langsung DISETUJUI otomatis dengan Nomor ID: ' + id,
      record: {
        ID_Pengamprahan: id,
        Nama_Pengaju: String(p.Nama_Pengaju).trim(),
        NIP_NIK: maskNip(String(p.NIP_NIK).trim()),
        Mapel: String(p.Mapel).trim(),
        Kelas: String(p.Kelas).trim(),
        Tanggal_Pakai: tanggal,
        Jam_Mulai: jamMulai,
        Jam_Selesai: jamSelesai,
        Lokasi_Papan: p.Lokasi_Papan,
        Keterangan: String(p.Keterangan).trim(),
        Status: 'Disetujui',
        Catatan_Admin: 'Disetujui otomatis oleh sistem',
        Created_At: createdAt
      }
    };
  } catch (err) {
    return { success: false, message: 'Terjadi kesalahan sistem: ' + err.message };
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

// ---------------------------------------------------------------------
// 5. Dashboard Realtime Kondisi PID Harian & Per Jam (Auto-Sync 5 Detik)
// ---------------------------------------------------------------------
function getDashboardPIDData(tanggalParam) {
  try {
    var now = new Date();
    var targetDate = tanggalParam ? normDate(tanggalParam) : Utilities.formatDate(now, TZ, 'yyyy-MM-dd');
    var serverTime = Utilities.formatDate(now, TZ, 'HH:mm:ss');
    var lokasiList = getMasterLokasi();

    var sheet = getPengamprahanSheet();
    var lastRow = sheet.getLastRow();
    var bookings = [];

    if (lastRow >= 2) {
      var data = sheet.getRange(1, 1, lastRow, HEADERS_PENGAMPRAHAN.length).getDisplayValues();
      for (var i = 1; i < data.length; i++) {
        var r = data[i];
        if (!r[0]) continue;
        var rowDate = normDate(r[5]);
        var status = String(r[10]).trim();
        if (rowDate === targetDate && status === 'Disetujui') {
          bookings.push({
            ID_Pengamprahan: String(r[0]),
            Nama_Pengaju: String(r[1]),
            NIP_NIK: maskNip(String(r[2])),
            Mapel: String(r[3]),
            Kelas: String(r[4]),
            Tanggal_Pakai: rowDate,
            Jam_Mulai: normTime(r[6]),
            Jam_Selesai: normTime(r[7]),
            Lokasi_Papan: String(r[8]),
            Keterangan: String(r[9]),
            Status: status,
            Catatan_Admin: String(r[11] || ''),
            Created_At: String(r[12] || '')
          });
        }
      }
    }

    return {
      tanggal: targetDate,
      serverTime: serverTime,
      totalRowsInSheet: lastRow,
      lokasiList: lokasiList,
      bookings: bookings
    };
  } catch (err) {
    Logger.log('Error getDashboardPIDData: ' + err);
    return {
      tanggal: Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'),
      serverTime: Utilities.formatDate(new Date(), TZ, 'HH:mm:ss'),
      totalRowsInSheet: 0,
      lokasiList: getMasterLokasi(),
      bookings: [],
      error: err.message
    };
  }
}

// ---------------------------------------------------------------------
// 6. Ambil Data Pengamprahan (Search, Filter & Pagination di Backend)
// ---------------------------------------------------------------------
function getPengamprahanData(params) {
  try {
    params = params || {};
    var sheet = getPengamprahanSheet();
    var lastRow = sheet.getLastRow();
    var rows = [];

    if (lastRow >= 2) {
      var data = sheet.getRange(1, 1, lastRow, HEADERS_PENGAMPRAHAN.length).getDisplayValues();
      for (var i = 1; i < data.length; i++) {
        var r = data[i];
        if (!r[0]) continue;
        rows.push({
          ID_Pengamprahan: String(r[0]),
          Nama_Pengaju: String(r[1]),
          NIP_NIK: maskNip(String(r[2])), // Langsung di-mask 3 digit belakang
          Mapel: String(r[3]),
          Kelas: String(r[4]),
          Tanggal_Pakai: normDate(r[5]),
          Jam_Mulai: normTime(r[6]),
          Jam_Selesai: normTime(r[7]),
          Lokasi_Papan: String(r[8]),
          Keterangan: String(r[9]),
          Status: String(r[10]),
          Catatan_Admin: String(r[11] || ''),
          Created_At: String(r[12] || '')
        });
      }
    }
    rows.reverse();

    var search = String(params.search || '').toLowerCase().trim();
    var status = params.status || '';
    var lokasi = params.lokasi || '';

    // Pencarian tidak menyertakan NIP asli demi keamanan privasi
    var filtered = rows.filter(function (it) {
      var okSearch = !search ||
        it.Nama_Pengaju.toLowerCase().indexOf(search) !== -1 ||
        it.Mapel.toLowerCase().indexOf(search) !== -1 ||
        it.Kelas.toLowerCase().indexOf(search) !== -1 ||
        it.ID_Pengamprahan.toLowerCase().indexOf(search) !== -1;
      return okSearch && (!status || it.Status === status) && (!lokasi || it.Lokasi_Papan === lokasi);
    });

    var pageSize = 10;
    var totalRows = filtered.length;
    var totalPages = Math.ceil(totalRows / pageSize) || 1;
    var page = parseInt(params.page || 1, 10);
    if (isNaN(page) || page < 1) page = 1;
    if (page > totalPages) page = totalPages;

    var pageData = filtered.slice((page - 1) * pageSize, page * pageSize);

    return { data: pageData, page: page, totalPages: totalPages, totalRows: totalRows };
  } catch (err) {
    Logger.log('Error getPengamprahanData: ' + err);
    return { data: [], page: 1, totalPages: 1, totalRows: 0, error: err.message };
  }
}

// ---------------------------------------------------------------------
// 7. Pembatalan Mandiri oleh Guru (Verifikasi NIP/NIK Utuh di Server)
// ---------------------------------------------------------------------
function cancelPengamprahan(id, nip) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var sheet = getPengamprahanSheet();
    var lastRow = sheet.getLastRow();
    if (lastRow < 2) return { success: false, message: 'Data tidak ditemukan.' };

    var inputNip = String(nip || '').trim();
    if (!inputNip || inputNip.indexOf('•') !== -1) {
      return { success: false, message: 'Masukkan NIP/NIK asli Anda secara lengkap (bukan NIP yang disensor).' };
    }

    var data = sheet.getRange(1, 1, lastRow, HEADERS_PENGAMPRAHAN.length).getDisplayValues();
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]) !== String(id)) continue;

      if (String(data[i][2]).trim() !== inputNip) {
        return { success: false, message: 'NIP/NIK tidak cocok! Hanya guru pengaju bersangkutan yang dapat membatalkan jadwal ini.' };
      }
      if (String(data[i][10]) === 'Dibatalkan') {
        return { success: false, message: 'Pengamprahan ini sudah berstatus Dibatalkan sebelumnya.' };
      }

      var today = new Date();
      var stamp = Utilities.formatDate(today, 'Asia/Jakarta', 'dd/MM/yyyy HH:mm:ss');
      sheet.getRange(i + 1, 11, 1, 2).setValues([[
        'Dibatalkan',
        'Dibatalkan mandiri oleh pengaju pada ' + stamp
      ]]);
      SpreadsheetApp.flush();

      return { success: true, message: 'Jadwal pengamprahan ' + id + ' berhasil dibatalkan. Slot PID kini kembali kosong.' };
    }
    return { success: false, message: 'ID Pengamprahan tidak ditemukan.' };
  } catch (err) {
    return { success: false, message: 'Gagal membatalkan: ' + err.message };
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

// ---------------------------------------------------------------------
// 8. Histori Per Ruangan
// ---------------------------------------------------------------------
function getHistoriByLokasi(lokasi) {
  try {
    var sheet = getPengamprahanSheet();
    var lastRow = sheet.getLastRow();
    if (lastRow < 2) return [];

    var data = sheet.getRange(1, 1, lastRow, HEADERS_PENGAMPRAHAN.length).getDisplayValues();
    var result = [];
    for (var i = 1; i < data.length; i++) {
      var r = data[i];
      if (r[0] && String(r[8]) === String(lokasi)) {
        result.push({
          ID_Pengamprahan: String(r[0]),
          Nama_Pengaju: String(r[1]),
          Mapel: String(r[3]),
          Kelas: String(r[4]),
          Tanggal_Pakai: normDate(r[5]),
          Jam_Mulai: normTime(r[6]),
          Jam_Selesai: normTime(r[7]),
          Keterangan: String(r[9]),
          Status: String(r[10])
        });
      }
    }
    result.reverse();
    return result.slice(0, 100);
  } catch (err) {
    Logger.log('Error getHistoriByLokasi: ' + err);
    return [];
  }
}

// ---------------------------------------------------------------------
// 9. Analitik Penggunaan PID
// ---------------------------------------------------------------------
function getAnalyticsData() {
  var empty = { totalBulanIni: 0, topLokasi: '-', topMapel: '-', pidRank: [] };
  try {
    var sheet = getPengamprahanSheet();
    var lastRow = sheet.getLastRow();
    if (lastRow < 2) return empty;

    var data = sheet.getRange(1, 1, lastRow, HEADERS_PENGAMPRAHAN.length).getDisplayValues();
    var thisMonth = Utilities.formatDate(new Date(), TZ, 'yyyy-MM');
    var totalBulanIni = 0;
    var lokasiCount = {};
    var mapelCount = {};

    for (var i = 1; i < data.length; i++) {
      var r = data[i];
      if (!r[0] || String(r[10]) !== 'Disetujui') continue;

      if (normDate(r[5]).slice(0, 7) === thisMonth) totalBulanIni++;

      var lok = r[8] || 'Lainnya';
      lokasiCount[lok] = (lokasiCount[lok] || 0) + 1;

      var mapel = String(r[3] || 'Lainnya').trim();
      mapelCount[mapel] = (mapelCount[mapel] || 0) + 1;
    }

    var pidRank = Object.keys(lokasiCount).map(function (l) { return { lokasi: l, count: lokasiCount[l] }; });
    pidRank.sort(function (a, b) { return b.count - a.count; });

    var mapelRank = Object.keys(mapelCount).map(function (m) { return { mapel: m, count: mapelCount[m] }; });
    mapelRank.sort(function (a, b) { return b.count - a.count; });

    return {
      totalBulanIni: totalBulanIni,
      topLokasi: pidRank.length ? pidRank[0].lokasi : '-',
      topMapel: mapelRank.length ? mapelRank[0].mapel : '-',
      pidRank: pidRank
    };
  } catch (err) {
    Logger.log('Error getAnalyticsData: ' + err);
    return empty;
  }
}

// =====================================================================
// API BRIDGE UNTUK FRONTEND VERCEL (GitHub -> Vercel -> Apps Script)
// =====================================================================

/**
 * Jalankan fungsi ini SATU KALI dari editor Apps Script.
 * Ganti nilai di bawah dengan secret acak yang sama dengan GAS_API_SECRET
 * pada Environment Variables Vercel.
 */
function setAmprahApiSecret() {
  var secret = '198910112023211015KETUTNANDAARIYUDA';
  if (secret.indexOf('GANTI_') === 0 || secret.length < 32) {
    throw new Error('Ganti nilai secret di fungsi setAmprahApiSecret() terlebih dahulu.');
  }
  PropertiesService.getScriptProperties().setProperty('AMPRAH_API_SECRET', secret);
  return 'Secret API berhasil disimpan.';
}

/**
 * Vercel mengirim POST JSON ke URL Web App Apps Script.
 * API hanya menerima aksi yang terdaftar di ALLOWED_ACTIONS.
 */
function doPost(e) {
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var savedSecret = PropertiesService
  .getScriptProperties()
  .getProperty('GAS_API_SECRET');
    if (!savedSecret || !body.secret || body.secret !== savedSecret) {
      return jsonApiResponse({ error: 'Unauthorized: secret API tidak valid.' });
    }

    var args = Array.isArray(body.args) ? body.args : [];
    var result;
    switch (body.action) {
      case 'getMasterLokasi':
        result = getMasterLokasi();
        break;
      case 'getDashboardPIDData':
        result = getDashboardPIDData(args[0]);
        break;
      case 'submitPengamprahan':
        result = submitPengamprahan(args[0]);
        break;
      case 'getPengamprahanData':
        result = getPengamprahanData(args[0]);
        break;
      case 'cancelPengamprahan':
        result = cancelPengamprahan(args[0], args[1]);
        break;
      case 'getHistoriByLokasi':
        result = getHistoriByLokasi(args[0]);
        break;
      case 'getAnalyticsData':
        result = getAnalyticsData();
        break;
      default:
        return jsonApiResponse({ error: 'Aksi API tidak dikenal.' });
    }

    return jsonApiResponse({ data: result });
  } catch (err) {
    return jsonApiResponse({ error: err && err.message ? err.message : String(err) });
  }
}

function jsonApiResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
