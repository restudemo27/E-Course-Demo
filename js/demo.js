/* ==================================================================
   SYARIFAH COURSE — MESIN DEMO (100% berjalan di browser)
   ------------------------------------------------------------------
   • Menjalankan Kode.gs ASLI (js/demo-backend.js) dengan tiruan layanan
     Google: Sheets, Drive, Cache, Properties, Lock, Utilities.
   • Data tabel disimpan di localStorage, berkas unggahan di IndexedDB.
     Semuanya hanya ada di browser pengunjung.
   • TIDAK ada koneksi ke Google Sheets, Drive, Apps Script, atau data asli.
   • Frontend (ui.js, api.js, siswa.js, guru.js, app.js) dipakai apa adanya;
     berkas ini memasang jembatan google.script.run tiruan sebelum api.js.
   ================================================================== */
(function () {
  'use strict';
  var PREFIX = 'scdemo:', KUNCI_DUNIA = 'dunia', VERSI = 1;
  var MANIFEST = window.SC_DEMO_MATERI || {};          // PDF contoh: nama → { size, pages }

  // ----------------------------------------------------------------
  // 1) ISOLASI PENYIMPANAN — semua kunci frontend diberi awalan "scdemo:"
  //    supaya tidak bercampur dengan web utama di domain github.io yang sama.
  // ----------------------------------------------------------------
  var SP = window.Storage && Storage.prototype;
  var asli = SP ? { get: SP.getItem, set: SP.setItem, rm: SP.removeItem } : null;
  var pk = function (k) { k = String(k); return k.indexOf(PREFIX) === 0 ? k : PREFIX + k; };
  if (SP) {
    SP.getItem = function (k) { return asli.get.call(this, pk(k)); };
    SP.setItem = function (k, v) { return asli.set.call(this, pk(k), v); };
    SP.removeItem = function (k) { return asli.rm.call(this, pk(k)); };
  }
  var wadah = function (j) { try { return window[j]; } catch (e) { return null; } };
  var Simpan = {
    ok: true,
    baca: function (k) { try { return asli.get.call(wadah('localStorage'), PREFIX + k); } catch (e) { Simpan.ok = false; return null; } },
    tulis: function (k, v) { try { asli.set.call(wadah('localStorage'), PREFIX + k, v); return true; } catch (e) { Simpan.ok = false; return false; } },
    hapusAwalan: function (awalan) {
      ['localStorage', 'sessionStorage'].forEach(function (j) {
        try { var s = wadah(j); Object.keys(s).forEach(function (k) { if (k.indexOf(PREFIX + (awalan || '')) === 0) asli.rm.call(s, k); }); } catch (e) { /* diblokir */ }
      });
    }
  };

  // ----------------------------------------------------------------
  // 2) BYTE, BASE64, SHA-256, HMAC, MD5 (sinkron, seperti Utilities di GAS)
  // ----------------------------------------------------------------
  var enc = new TextEncoder(), dec = new TextDecoder();
  function keU8(x) {
    if (x === null || x === undefined) return new Uint8Array(0);
    if (x instanceof Uint8Array) return x;
    if (ArrayBuffer.isView(x)) return new Uint8Array(x.buffer, x.byteOffset, x.byteLength);
    if (Array.isArray(x)) { var u = new Uint8Array(x.length); for (var i = 0; i < x.length; i++) u[i] = x[i] & 255; return u; }
    return enc.encode(String(x));
  }
  function bertanda(u8) { return new Int8Array(u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength)); }
  function biner(u8) { var s = '', CH = 0x8000; for (var i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH)); return s; }
  function b64(u8) { return btoa(biner(u8)); }
  function unb64(s) { var b = atob(String(s).replace(/\s+/g, '')), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  var K256 = new Uint32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d,
    0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
    0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
  function sha256(data) {
    var H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
    var l = data.length, n = ((l + 9 + 63) >> 6) << 6, b = new Uint8Array(n), dv = new DataView(b.buffer), w = new Uint32Array(64), i;
    b.set(data); b[l] = 0x80; dv.setUint32(n - 4, (l * 8) >>> 0); dv.setUint32(n - 8, Math.floor(l * 8 / 4294967296));
    for (var o = 0; o < n; o += 64) {
      for (i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
      for (i = 16; i < 64; i++) {
        var x = w[i - 15], y = w[i - 2];
        w[i] = (w[i - 16] + (((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)) + w[i - 7] + (((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10))) | 0;
      }
      var a = H[0], bb = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (i = 0; i < 64; i++) {
        var t1 = (h + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K256[i] + w[i]) | 0;
        var t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0;
      }
      H[0] += a; H[1] += bb; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
    }
    var out = new Uint8Array(32), od = new DataView(out.buffer);
    for (i = 0; i < 8; i++) od.setUint32(i * 4, H[i]);
    return out;
  }
  function hmac256(msg, key) {
    if (key.length > 64) key = sha256(key);
    var ip = new Uint8Array(64 + msg.length), op = new Uint8Array(96);
    for (var i = 0; i < 64; i++) { var k = key[i] || 0; ip[i] = k ^ 0x36; op[i] = k ^ 0x5c; }
    ip.set(msg, 64); op.set(sha256(ip), 64);
    return sha256(op);
  }
  var MD5S = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
  var MD5K = []; for (var mi = 0; mi < 64; mi++) MD5K[mi] = Math.floor(Math.abs(Math.sin(mi + 1)) * 4294967296) | 0;
  function md5(data) {
    var l = data.length, n = ((l + 9 + 63) >> 6) << 6, b = new Uint8Array(n), dv = new DataView(b.buffer), i;
    b.set(data); b[l] = 0x80; dv.setUint32(n - 8, (l * 8) >>> 0, true); dv.setUint32(n - 4, Math.floor(l * 8 / 4294967296), true);
    var a0 = 0x67452301, b0 = 0xefcdab89 | 0, c0 = 0x98badcfe | 0, d0 = 0x10325476, M = new Int32Array(16);
    for (var o = 0; o < n; o += 64) {
      for (i = 0; i < 16; i++) M[i] = dv.getInt32(o + i * 4, true);
      var A = a0, B = b0, C = c0, D = d0, F, g;
      for (i = 0; i < 64; i++) {
        if (i < 16) { F = (B & C) | (~B & D); g = i; } else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
        else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; } else { F = C ^ (B | ~D); g = (7 * i) % 16; }
        F = (F + A + MD5K[i] + M[g]) | 0; A = D; D = C; C = B; B = (B + ((F << MD5S[i]) | (F >>> (32 - MD5S[i])))) | 0;
      }
      a0 = (a0 + A) | 0; b0 = (b0 + B) | 0; c0 = (c0 + C) | 0; d0 = (d0 + D) | 0;
    }
    var out = new Uint8Array(16), od = new DataView(out.buffer);
    od.setInt32(0, a0, true); od.setInt32(4, b0, true); od.setInt32(8, c0, true); od.setInt32(12, d0, true);
    return out;
  }
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var a = new Uint8Array(16); crypto.getRandomValues(a); a[6] = (a[6] & 15) | 64; a[8] = (a[8] & 63) | 128;
    var h = Array.prototype.map.call(a, function (x) { return (x + 256).toString(16).slice(1); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }
  function idAcak(p) { var a = new Uint8Array(14); crypto.getRandomValues(a); return p + Array.prototype.map.call(a, function (x) { return 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-'[x & 63]; }).join(''); }

  // ----------------------------------------------------------------
  // 3) TANGGAL (Asia/Jakarta = UTC+7, tanpa musim panas)
  // ----------------------------------------------------------------
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var dua = function (n) { return (n < 10 ? '0' : '') + n; };
  function bagianTanggal(d, tz) {
    if (!tz || /Jakarta/.test(tz)) { var t = new Date(d.getTime() + 7 * 3600000); return { y: t.getUTCFullYear(), M: t.getUTCMonth() + 1, d: t.getUTCDate(), H: t.getUTCHours(), m: t.getUTCMinutes(), s: t.getUTCSeconds() }; }
    var p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' })
      .formatToParts(d).forEach(function (x) { p[x.type] = +x.value; });
    return { y: p.year, M: p.month, d: p.day, H: p.hour % 24, m: p.minute, s: p.second };
  }
  function formatTanggal(d, tz, pola) {
    d = d instanceof Date ? d : new Date(d);
    var b = bagianTanggal(d, tz);
    return String(pola).replace(/yyyy|yy|MMMM|MMM|MM|dd|HH|mm|ss/g, function (k) {
      return { yyyy: String(b.y), yy: String(b.y).slice(2), MMMM: BULAN[b.M - 1], MMM: BULAN[b.M - 1].slice(0, 3), MM: dua(b.M), dd: dua(b.d), HH: dua(b.H), mm: dua(b.m), ss: dua(b.s) }[k];
    });
  }
  var hariIniWIB = function () { return formatTanggal(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd'); };
  var selisihHari = function (a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000); };

  // ----------------------------------------------------------------
  // 4) DUNIA DEMO (Sheets + Drive + Properties) — disimpan di localStorage
  // ----------------------------------------------------------------
  var W = null, CACHE = {}, BERKAS = {}, LOG = [];
  function duniaBaru() { return { v: VERSI, ss: {}, files: {}, folders: {}, props: {}, triggers: [], seed: '', siswa: '', ubah: false }; }
  function pengganti(k, v) { var raw = this[k]; return raw instanceof Date ? { $d: raw.getTime() } : v; }
  function pemulih(k, v) { return v && typeof v === 'object' && typeof v.$d === 'number' && Object.keys(v).length === 1 ? new Date(v.$d) : v; }
  function simpanDunia() {
    if (!W) return;
    var s; try { s = JSON.stringify(W, pengganti); } catch (e) { console.error('[demo] gagal menyimpan', e); return; }
    if (!Simpan.tulis(KUNCI_DUNIA, s) && !Info.peringatanPenuh) {
      Info.peringatanPenuh = true;
      if (window.UI) UI.toast('Penyimpanan browser penuh atau diblokir. Perubahan demo hanya bertahan sampai halaman ditutup.', 'warning');
    }
  }

  // ---- Sheets ----
  var angkaMirip = function (s) { return /^-?\d+(\.\d+)?$/.test(s) && s.length < 16; };
  function ubahNilai(v, f) {                 // meniru Sheets: teks angka/tanggal diubah kecuali kolom berformat teks '@'
    if (f === '@') return v;
    if (typeof v === 'string') { var t = v.trim(); if (angkaMirip(t)) return Number(t); if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return new Date(t + 'T00:00:00+07:00'); }
    return v;
  }
  function kosong(v) { return v === '' || v === null || v === undefined; }
  function rentang(sd, r, c, nr, nc) {
    var api = {
      getRow: function () { return r; }, getColumn: function () { return c; }, getNumRows: function () { return nr; }, getNumColumns: function () { return nc; },
      getValues: function () {
        var out = [];
        for (var i = 0; i < nr; i++) {
          var row = sd.data[r - 1 + i] || [], o = new Array(nc);
          for (var j = 0; j < nc; j++) { var v = row[c - 1 + j]; o[j] = kosong(v) ? '' : (v instanceof Date ? new Date(v.getTime()) : v); }
          out.push(o);
        }
        return out;
      },
      getDisplayValues: function () { return api.getValues().map(function (row) { return row.map(function (v) { return v instanceof Date ? formatTanggal(v, 'Asia/Jakarta', 'yyyy-MM-dd') : String(v); }); }); },
      getValue: function () { return api.getValues()[0][0]; },
      setValues: function (vals) {
        if (!vals || vals.length !== nr || vals.some(function (x) { return !x || x.length !== nc; })) throw new Error('The number of rows or columns in the data does not match the range.');
        for (var i = 0; i < nr; i++) {
          var rr = r - 1 + i, row = sd.data[rr] || (sd.data[rr] = []);
          for (var j = 0; j < nc; j++) {
            var v = vals[i][j];
            if (typeof v === 'string' && v.length > 50000) throw new Error('Your input contains more than the maximum of 50000 characters in a single cell.');
            row[c - 1 + j] = ubahNilai(v === undefined ? '' : v, sd.cf[c - 1 + j]);
          }
        }
        return api;
      },
      setValue: function (v) { return api.setValues([[v]]); },
      setNumberFormat: function (f) { for (var j = 0; j < nc; j++) sd.cf[c - 1 + j] = f; return api; },
      clearContent: function () { for (var i = 0; i < nr; i++) { var row = sd.data[r - 1 + i]; if (row) for (var j = 0; j < nc; j++) row[c - 1 + j] = ''; } return api; },
      setFontWeight: function () { return api; }, setBackground: function () { return api; }, setFontColor: function () { return api; },
      setHorizontalAlignment: function () { return api; }, setWrap: function () { return api; }
    };
    return api;
  }
  function lembar(sd) {
    var api = {
      getName: function () { return sd.name; }, setName: function (n) { sd.name = String(n); return api; },
      getLastRow: function () { for (var r = sd.data.length - 1; r >= 0; r--) { var row = sd.data[r]; if (row && row.some(function (v) { return !kosong(v); })) return r + 1; } return 0; },
      getLastColumn: function () { var m = 0; sd.data.forEach(function (row) { if (!row) return; for (var c = row.length - 1; c >= 0; c--) if (!kosong(row[c])) { m = Math.max(m, c + 1); break; } }); return m; },
      getMaxRows: function () { return sd.maxRows; }, getMaxColumns: function () { return sd.maxCols; },
      insertRowsAfter: function (a, n) { sd.maxRows += n; return api; },
      insertColumnsAfter: function (a, n) { sd.maxCols += n; return api; },
      deleteRow: function (r) { sd.data.splice(r - 1, 1); sd.maxRows = Math.max(1, sd.maxRows - 1); return api; },
      getRange: function (r, c, nr, nc) {
        nr = nr || 1; nc = nc || 1;
        if (r < 1 || c < 1 || nr < 1 || nc < 1 || r + nr - 1 > sd.maxRows || c + nc - 1 > sd.maxCols) throw new Error('Those rows/columns are out of bounds (' + sd.name + ').');
        return rentang(sd, r, c, nr, nc);
      },
      getDataRange: function () { return rentang(sd, 1, 1, Math.max(1, api.getLastRow()), Math.max(1, api.getLastColumn())); },
      setFrozenRows: function () { return api; }, autoResizeColumns: function () { return api; }, setColumnWidth: function () { return api; }
    };
    return api;
  }
  function lembarBaru(nama) { return { name: nama, data: [], cf: [], maxRows: 1000, maxCols: 26 }; }
  function buku(s) {
    var api = {
      getId: function () { return s.id; }, getName: function () { return s.name; }, rename: function (n) { s.name = n; },
      getUrl: function () { return 'https://docs.google.com/spreadsheets/d/' + s.id + '/edit'; },
      getSheetByName: function (n) { for (var i = 0; i < s.sheets.length; i++) if (s.sheets[i].name === n) return lembar(s.sheets[i]); return null; },
      getSheets: function () { return s.sheets.map(lembar); }, getActiveSheet: function () { return lembar(s.sheets[0]); },
      insertSheet: function (n) { var x = lembarBaru(n); s.sheets.push(x); return lembar(x); },
      deleteSheet: function (sh) { s.sheets = s.sheets.filter(function (x) { return x.name !== sh.getName(); }); },
      setSpreadsheetTimeZone: function () { return api; }
    };
    return api;
  }

  // ---- Blob & Drive ----
  function latin1(u8) { return biner(u8); }
  function blob(data, mime, nama) {
    var u8 = (typeof data === 'string' || data === null || data === undefined) ? enc.encode(data === null || data === undefined ? '' : data) : keU8(data).slice();
    var b = {
      _u8: function () { return u8; },
      getBytes: function () { return bertanda(u8); },
      getContentType: function () { return mime || 'application/octet-stream'; },
      setContentType: function (m) { mime = m; return b; },
      getName: function () { return nama || null; }, setName: function (n) { nama = n; return b; },
      getDataAsString: function (cs) { return cs && /8859|latin/i.test(cs) ? latin1(u8) : dec.decode(u8); },
      getAs: function (m) { var x = blob(u8, m, nama); x._dariKonversi = true; return x; },
      copyBlob: function () { return blob(u8, mime, nama); }
    };
    return b;
  }
  function berkasBaru(bl, induk) {
    var nama = bl.getName() || 'Berkas', mime = bl.getContentType(), id = idAcak('1D');
    var st = bl._dariKonversi && MANIFEST[nama];
    var f = { id: id, name: nama, mime: mime, parent: induk, trashed: false, kind: st ? 'statis' : 'unggah', size: st ? st.size : bl._u8().length, pages: st ? st.pages : 0 };
    W.files[id] = f;
    if (!st) { var rec = { u8: bl._u8().slice(), mime: mime, name: nama }; BERKAS[id] = rec; idbTulis(id, rec); }
    return berkas(f);
  }
  function berkas(f) {
    var api = {
      getId: function () { return f.id; }, getName: function () { return f.name; }, setName: function (n) { f.name = n; return api; },
      getSize: function () { return f.size || 0; }, getMimeType: function () { return f.mime; },
      getUrl: function () { return 'https://drive.google.com/file/d/' + f.id + '/view'; },
      moveTo: function (fd) { f.parent = fd.getId(); return api; },
      setTrashed: function (t) { f.trashed = !!t; if (t && f.kind === 'unggah') { delete BERKAS[f.id]; idbHapus(f.id); } return api; },
      isTrashed: function () { return !!f.trashed; },
      setSharing: function () { return api; },
      getBlob: function () {
        if (f.kind === 'statis') return blob(new Array((f.pages || 1) + 1).join('<< /Type /Page >>\n'), 'application/pdf', f.name);
        return blob(BERKAS[f.id] ? BERKAS[f.id].u8 : new Uint8Array(0), f.mime, f.name);
      }
    };
    return api;
  }
  function map(arr) { var i = 0; return { hasNext: function () { return i < arr.length; }, next: function () { return arr[i++]; } }; }
  function folder(fd) {
    var api = {
      getId: function () { return fd.id; }, getName: function () { return fd.name; },
      getUrl: function () { return 'https://drive.google.com/drive/folders/' + fd.id; },
      createFolder: function (n) { return folderBaru(n, fd.id); },
      createFile: function (bl, isi, mime) { if (typeof bl === 'string') bl = blob(isi, mime, bl); return berkasBaru(bl, fd.id); },
      getFiles: function () { return map(Object.keys(W.files).map(function (k) { return W.files[k]; }).filter(function (f) { return f.parent === fd.id && !f.trashed; }).map(berkas)); },
      getFolders: function () { return map(Object.keys(W.folders).map(function (k) { return W.folders[k]; }).filter(function (x) { return x.parent === fd.id; }).map(folder)); },
      setTrashed: function () { return api; }
    };
    return api;
  }
  function folderBaru(nama, induk) { var id = idAcak('1F'); W.folders[id] = { id: id, name: nama, parent: induk }; return folder(W.folders[id]); }

  // ---- Semua layanan untuk satu eksekusi (dibuat ulang setiap panggilan, seperti GAS) ----
  function layanan() {
    var cacheGet = function (k) { var e = CACHE[k]; if (!e) return null; if (e.exp < Date.now()) { delete CACHE[k]; return null; } return e.v; };
    var cachePut = function (k, v, ttl) {
      v = String(v);
      if (v.length > 34000 && enc.encode(v).length > 102400) throw new Error('Argument too large: value');
      CACHE[k] = { v: v, exp: Date.now() + Math.min(ttl || 600, 21600) * 1000 };
    };
    var cache = {
      get: cacheGet, getAll: function (ks) { var o = {}; (ks || []).forEach(function (k) { var v = cacheGet(k); if (v !== null) o[k] = v; }); return o; },
      put: cachePut, putAll: function (o, ttl) { Object.keys(o).forEach(function (k) { cachePut(k, o[k], ttl); }); },
      remove: function (k) { delete CACHE[k]; }, removeAll: function (ks) { (ks || []).forEach(function (k) { delete CACHE[k]; }); }
    };
    var props = {
      getProperty: function (k) { return Object.prototype.hasOwnProperty.call(W.props, k) ? W.props[k] : null; },
      getProperties: function () { return Object.assign({}, W.props); }, getKeys: function () { return Object.keys(W.props); },
      setProperty: function (k, v) { W.props[k] = String(v); return props; },
      setProperties: function (o, hapusLain) { if (hapusLain) W.props = {}; Object.keys(o || {}).forEach(function (k) { W.props[k] = String(o[k]); }); return props; },
      deleteProperty: function (k) { delete W.props[k]; return props; }, deleteAllProperties: function () { W.props = {}; return props; }
    };
    var kunci = { tryLock: function () { return true; }, waitLock: function () {}, releaseLock: function () {}, hasLock: function () { return true; } };
    var pemicu = function (t) { return { getHandlerFunction: function () { return t.fn; }, getUniqueId: function () { return t.id; }, _t: t }; };
    var rantai = function (fn) {
      var t = { fn: fn, id: idAcak('t') }, buat = { create: function () { W.triggers.push(t); return pemicu(t); } };
      var x = { everyMinutes: function () { return x; }, everyHours: function () { return x; }, everyDays: function () { return x; }, atHour: function () { return x; },
        nearMinute: function () { return x; }, inTimezone: function () { return x; }, onWeekDay: function () { return x; }, create: buat.create };
      return { timeBased: function () { return x; } };
    };
    var keluaran = function (s) { var o = { getContent: function () { return s; }, setContent: function (x) { s = x; return o; }, setMimeType: function () { return o; } }; return o; };
    return {
      SpreadsheetApp: {
        create: function (n) { var id = idAcak('1S'); W.ss[id] = { id: id, name: n, sheets: [lembarBaru('Sheet1')] }; W.files[id] = { id: id, name: n, mime: 'application/vnd.google-apps.spreadsheet', parent: 'root', kind: 'ss', size: 0 }; return buku(W.ss[id]); },
        openById: function (id) { if (!W.ss[id]) throw new Error('Unexpected error while getting the method or property openById on object SpreadsheetApp.'); return buku(W.ss[id]); },
        openByUrl: function (u) { var m = /\/d\/([A-Za-z0-9_-]+)/.exec(String(u)); return this.openById(m ? m[1] : ''); },
        flush: function () {}
      },
      DriveApp: {
        createFolder: function (n) { return folderBaru(n, 'root'); },
        getFolderById: function (id) { if (!W.folders[id]) throw new Error('No item with the given ID could be found.'); return folder(W.folders[id]); },
        getFileById: function (id) { if (!W.files[id]) throw new Error('No item with the given ID could be found.'); return berkas(W.files[id]); },
        getRootFolder: function () { return folder({ id: 'root', name: 'My Drive' }); },
        Access: { ANYONE_WITH_LINK: 'ANYONE_WITH_LINK', ANYONE: 'ANYONE', PRIVATE: 'PRIVATE' }, Permission: { VIEW: 'VIEW', EDIT: 'EDIT' }
      },
      PropertiesService: { getScriptProperties: function () { return props; } },
      CacheService: { getScriptCache: function () { return cache; }, getUserCache: function () { return cache; } },
      LockService: { getScriptLock: function () { return kunci; }, getUserLock: function () { return kunci; } },
      Utilities: {
        DigestAlgorithm: { SHA_256: 'sha256', MD5: 'md5' }, Charset: { UTF_8: 'UTF-8', US_ASCII: 'US-ASCII' },
        computeDigest: function (alg, v) { var u = keU8(v); return bertanda(alg === 'md5' ? md5(u) : sha256(u)); },
        computeHmacSha256Signature: function (v, k) { return bertanda(hmac256(keU8(v), keU8(k))); },
        base64Encode: function (x) { return b64(keU8(x)); },
        base64EncodeWebSafe: function (x) { return b64(keU8(x)).replace(/\+/g, '-').replace(/\//g, '_'); },
        base64Decode: function (s) { return bertanda(unb64(s)); },
        base64DecodeWebSafe: function (s) { return bertanda(unb64(String(s).replace(/-/g, '+').replace(/_/g, '/'))); },
        newBlob: blob, getUuid: uuid, sleep: function () {}, formatDate: formatTanggal
      },
      ContentService: { createTextOutput: function (s) { return keluaran(s || ''); }, MimeType: { JSON: 'JSON', TEXT: 'TEXT' } },
      Session: { getEffectiveUser: function () { return { getEmail: function () { return 'pemilik@syarifah.demo'; } }; },
        getActiveUser: function () { return { getEmail: function () { return 'pemilik@syarifah.demo'; } }; }, getScriptTimeZone: function () { return 'Asia/Jakarta'; } },
      ScriptApp: {
        getProjectTriggers: function () { return W.triggers.map(pemicu); },
        deleteTrigger: function (t) { W.triggers = W.triggers.filter(function (x) { return x !== t._t && x.id !== (t._t || {}).id; }); },
        newTrigger: rantai
      },
      HtmlService: { createHtmlOutput: function (s) { return keluaran(s || ''); }, createHtmlOutputFromFile: function () { return keluaran(''); }, XFrameOptionsMode: { ALLOWALL: 'ALLOWALL', DEFAULT: 'DEFAULT' } },
      Logger: { log: function (s) { LOG.push(String(s)); if (LOG.length > 200) LOG.shift(); } },
      console: { log: function () {}, info: function () {}, warn: function () { console.warn.apply(console, ['[demo-server]'].concat([].slice.call(arguments))); },
        error: function () { console.warn.apply(console, ['[demo-server]'].concat([].slice.call(arguments))); } },
      UrlFetchApp: { fetch: function () { throw new Error('Versi demo tidak terhubung ke internet.'); } },
      MailApp: { sendEmail: function () {} }
    };
  }
  function jalankan(nama, args) {
    var s = layanan();
    var panggil = window.SCDemoBackend(s.SpreadsheetApp, s.DriveApp, s.PropertiesService, s.CacheService, s.LockService, s.Utilities,
      s.ContentService, s.Session, s.ScriptApp, s.HtmlService, s.Logger, s.console, s.UrlFetchApp, s.MailApp);
    return panggil(nama, args || []);
  }

  // ----------------------------------------------------------------
  // 5) BERKAS UNGGAHAN DI INDEXEDDB (memuat semua ke memori saat mulai)
  // ----------------------------------------------------------------
  var IDB = null;
  function idbBuka() {
    return new Promise(function (ok) {
      var selesai = function () { ok(); ok = function () {}; };
      setTimeout(selesai, 2500);
      try {
        var r = indexedDB.open('scdemo-berkas', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('b'); };
        r.onsuccess = function () { IDB = r.result; selesai(); };
        r.onerror = r.onblocked = selesai;
      } catch (e) { selesai(); }
    });
  }
  function idbMuat() {
    return idbBuka().then(function () {
      if (!IDB) return;
      return new Promise(function (ok) {
        try {
          var req = IDB.transaction('b', 'readonly').objectStore('b').openCursor();
          req.onsuccess = function () { var c = req.result; if (c) { BERKAS[c.key] = c.value; c.continue(); } else ok(); };
          req.onerror = function () { ok(); };
        } catch (e) { ok(); }
      });
    });
  }
  function idbTx(fn) {
    return new Promise(function (ok) {
      if (!IDB) return ok();
      try { var tx = IDB.transaction('b', 'readwrite'); fn(tx.objectStore('b')); tx.oncomplete = tx.onerror = tx.onabort = function () { ok(); }; } catch (e) { ok(); }
    });
  }
  function idbTulis(id, rec) { idbTx(function (s) { s.put(rec, id); }); }
  function idbHapus(id) { idbTx(function (s) { s.delete(id); }); }
  function idbKosongkan() { return idbTx(function (s) { s.clear(); }); }

  // ----------------------------------------------------------------
  // 6) MESIN: semai data, jalankan aksi, reset
  // ----------------------------------------------------------------
  var Info = { disegarkan: false, galat: '', peringatanPenuh: false };
  function semai() {
    W = duniaBaru(); CACHE = {}; BERKAS = {}; LOG = [];
    idbKosongkan();
    var t0 = performance.now(), hasil = jalankan('siapkanDemoBrowser', []);
    W.seed = hasil.tanggal; W.siswa = hasil.siswa; W.ubah = false;
    Info.msSemai = Math.round(performance.now() - t0);
    Simpan.hapusAwalan('scc:'); Simpan.hapusAwalan('sc_sesi');
    simpanDunia();
  }
  var BACA = /^(app\.publik|auth\.(login|saya|keluar)|siswa\.boot|materi\.(saya|list)|latihan\.(saya|ambil|list|detail)|hasil\.detail|nilai\.(saya|ringkasan)|jadwal\.(saya|list)|profil\.saya|guru\.dashboard|master\.list|siswa\.list|hadir\.ambil|laporan\.data|bayar\.list|import\.baca|audit\.list|batch)$/;
  var Mesin = {
    siap: null,
    apiRun: function (body) {
      var aksi = ''; try { aksi = String(JSON.parse(body).action || ''); } catch (e) { /* */ }
      var out = jalankan('apiRun', [body]);
      if (!BACA.test(aksi)) { try { if (JSON.parse(out).success) W.ubah = true; } catch (e) { /* */ } }
      simpanDunia();
      return out;
    },
    reset: function () {
      Object.keys(URLBLOB).forEach(function (k) { try { URL.revokeObjectURL(URLBLOB[k]); } catch (e) { /* */ } });
      Simpan.hapusAwalan('');
      return idbKosongkan();
    },
    info: function () { return { seed: W && W.seed, siswa: W && W.siswa, ubah: !!(W && W.ubah), simpanOk: Simpan.ok, galat: Info.galat }; },
    berkas: function (id) { return W && W.files[id]; }
  };
  var berkasSiap = false;
  (function () {                                       // dunia tersimpan dibaca sinkron agar tautan berkas bisa langsung dipetakan
    var teks = Simpan.baca(KUNCI_DUNIA);
    try { var x = teks ? JSON.parse(teks, pemulih) : null; if (x && x.v === VERSI && x.seed) W = x; } catch (e) { W = null; }
  })();
  Mesin.siap = idbMuat().then(function () {
    berkasSiap = true;
    var lama = W;
    if (!lama) { semai(); return; }
    var umur = selisihHari(lama.seed, hariIniWIB());
    if ((umur >= 1 && !lama.ubah) || umur >= 7) { semai(); Info.disegarkan = umur >= 7 && lama.ubah; }
  }).catch(function (e) {
    console.error('[demo] gagal menyiapkan data demo:', e);
    Info.galat = String(e && e.message || e);
    if (!W) W = duniaBaru();
  });
  window.SCDemo = Mesin;

  // ----------------------------------------------------------------
  // 7) JEMBATAN google.script.run TIRUAN — dipakai api.js (jalur "viaGas")
  // ----------------------------------------------------------------
  function pelari(ok, gagal) {
    return {
      withSuccessHandler: function (f) { return pelari(f, gagal); },
      withFailureHandler: function (f) { return pelari(ok, f); },
      withUserObject: function () { return pelari(ok, gagal); },
      apiRun: function (body) {
        Mesin.siap.then(function () {
          setTimeout(function () {
            var out;
            try { out = Mesin.apiRun(body); } catch (e) { console.error('[demo]', e); if (gagal) gagal(e); return; }
            if (ok) ok(out);
          }, 60 + Math.round(Math.random() * 120));
        });
      },
      apiWarm: function () { if (ok) setTimeout(function () { ok('ok'); }, 0); }
    };
  }
  window.google = window.google || {};
  window.google.script = { run: pelari(null, null) };

  // ----------------------------------------------------------------
  // 8) BERKAS: tautan Google Drive diarahkan ke salinan lokal
  // ----------------------------------------------------------------
  var URLBLOB = {};
  var RX = /^https?:\/\/drive\.google\.com\/(?:file\/d\/([^/?#]+)(?:\/(preview|view))?|uc\?(?:[^#]*?&)?id=([^&#]+)|thumbnail\?(?:[^#]*?&)?id=([^&#]+)|open\?(?:[^#]*?&)?id=([^&#]+))/;
  function urai(url) {
    var m = RX.exec(String(url || '')); if (!m) return null;
    return { id: decodeURIComponent(m[1] || m[3] || m[4] || m[5]), jenis: m[3] ? 'unduh' : m[4] ? 'gambar' : 'lihat' };
  }
  function urlBerkas(id) {
    var f = W && W.files[id]; if (!f || f.trashed) return '';
    if (f.kind === 'statis') return new URL('demo/materi/' + encodeURIComponent(f.name), document.baseURI).href;
    var b = BERKAS[id]; if (!b) return '';
    return URLBLOB[id] || (URLBLOB[id] = URL.createObjectURL(new Blob([b.u8], { type: b.mime || f.mime || 'application/octet-stream' })));
  }
  function urlPenampil(id) {
    var f = (W && W.files[id]) || {};
    return new URL('demo/viewer.html', document.baseURI).href + '#' + new URLSearchParams({ src: urlBerkas(id), nama: f.name || 'Berkas', mime: f.mime || '' }).toString();
  }
  function unduh(id) {
    var f = W && W.files[id], u = urlBerkas(id);
    if (!u) { if (window.UI) UI.toast('Berkas tidak ditemukan di data demo.', 'error'); return; }
    var a = document.createElement('a'); a.href = u; a.download = f.name; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
  }
  var tertunda = [];
  function olah(el, asal) {
    var tag = el.tagName, atr = tag === 'A' ? 'href' : 'src', m = urai(asal || el.getAttribute(atr));
    if (!m) return;
    if (!W || !berkasSiap) { tertunda.push([el, asal]); return; }
    if (tag === 'IFRAME') el.setAttribute('src', urlPenampil(m.id));
    else if (tag === 'IMG') {
      var s = urlBerkas(m.id), pasangan = /nextElementSibling/.test(el.getAttribute('onerror') || '') ? el.nextElementSibling : null;
      if (s) { el.setAttribute('src', s); el.hidden = false; if (pasangan) pasangan.hidden = true; }
      else { el.removeAttribute('src'); el.hidden = true; if (pasangan) pasangan.hidden = false; }
    } else if (tag === 'A') {
      if (m.jenis === 'unduh') { el.setAttribute('href', urlBerkas(m.id) || '#'); el.setAttribute('download', (W.files[m.id] || {}).name || ''); el.removeAttribute('target'); }
      else el.setAttribute('href', urlPenampil(m.id));
    }
  }
  var GIF_KOSONG = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  var escAtr = function (s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;'); };
  function gantiHtml(html) {
    return html.replace(/\bsrc="(https?:\/\/drive\.google\.com\/[^"]*)"/g, function (semua, url) {
      var asal = url.replace(/&amp;/g, '&'), m = urai(asal); if (!m) return semua;
      if (W && berkasSiap) {
        var u = m.jenis === 'gambar' ? urlBerkas(m.id) : urlPenampil(m.id);
        if (u) return 'src="' + escAtr(u) + '"';
      }
      return 'src="' + (m.jenis === 'gambar' ? GIF_KOSONG : 'about:blank') + '" data-demo-src="' + escAtr(asal) + '"';
    });
  }
  var dIH = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
  if (dIH && dIH.set) {
    Object.defineProperty(Element.prototype, 'innerHTML', {
      configurable: true, enumerable: dIH.enumerable, get: dIH.get,
      set: function (v) { dIH.set.call(this, typeof v === 'string' && v.indexOf('drive.google.com') > -1 ? gantiHtml(v) : v); }
    });
  }
  var SEL = 'iframe[src*="drive.google.com"],img[src*="drive.google.com"],a[href*="drive.google.com"]';
  new MutationObserver(function (muts) {
    for (var i = 0; i < muts.length; i++) {
      var mu = muts[i];
      if (mu.type === 'attributes') { if (mu.target.matches && mu.target.matches(SEL)) olah(mu.target); continue; }
      for (var j = 0; j < mu.addedNodes.length; j++) {
        var n = mu.addedNodes[j]; if (n.nodeType !== 1) continue;
        if (n.matches(SEL)) olah(n);
        var q = n.querySelectorAll(SEL); for (var k = 0; k < q.length; k++) olah(q[k]);
      }
    }
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'href'] });
  var bukaAsli = window.open;
  window.open = function (url) {
    var m = urai(url), a = [].slice.call(arguments);
    if (m && W) { if (m.jenis === 'unduh') { unduh(m.id); return null; } a[0] = urlPenampil(m.id); }
    return bukaAsli.apply(window, a);
  };
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href*="drive.google.com"]') : null;
    if (!a) return;
    var m = urai(a.getAttribute('href')); if (!m) return;
    e.preventDefault();
    if (!W) return;
    if (m.jenis === 'unduh') unduh(m.id); else bukaAsli.call(window, urlPenampil(m.id), '_blank', 'noopener');
  }, true);

  // ----------------------------------------------------------------
  // 9) PENANDA "DEMO" + PANEL AKUN & DATA
  // ----------------------------------------------------------------
  var IKON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6"/><path d="M10 3v6.5L4.6 18.4A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.4-2.6L14 9.5V3"/><path d="M7.5 15h9"/></svg>';
  var AKUN = function () {
    return [
      { label: 'Admin', peran: 'guru', username: 'admin@syarifah.demo', ket: 'Akses penuh, termasuk Pengaturan', ic: 'shield' },
      { label: 'Guru', peran: 'guru', username: 'guru@syarifah.demo', ket: 'Siswa, presensi, materi, latihan, nilai', ic: 'idcard' },
      { label: 'Siswa', peran: 'siswa', username: (W && W.siswa) || 'SC' + hariIniWIB().slice(2, 4) + '001', ket: 'Materi, latihan soal, nilai, tagihan', ic: 'user' }
    ];
  };
  function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tglIndo(t) { if (!t) return '-'; var p = t.split('-'); return (+p[2]) + ' ' + BULAN[+p[1] - 1] + ' ' + p[0]; }
  async function masukSebagai(a, tombol) {
    if (tombol) { tombol.disabled = true; tombol.textContent = 'Masuk…'; }
    var r = await API.api('auth.login', { peran: a.peran, username: a.username, password: 'demo1234', ingat: true });
    if (!r.success) {
      if (tombol) { tombol.disabled = false; tombol.textContent = 'Masuk'; }
      UI.toast(r.message + ' Bila sandi akun ini sudah Anda ubah, tekan "Reset data demo".', 'error'); return;
    }
    API.Sesi.hapus(); API.Sesi.simpan(r.data.token, r.data.me, true);
    location.hash = r.data.me.peran === 'siswa' ? '#/siswa/beranda' : '#/guru/dashboard';
    location.reload();
  }
  function bukaPanel() {
    if (!window.UI || !window.API) return;
    var info = Mesin.info(), me = API.Sesi.me(), akun = AKUN();
    var baris = akun.map(function (a, i) {
      var aktif = me && String(me.username || me.email || '').toLowerCase() === a.username.toLowerCase();
      return '<div class="demo-row"><span class="da-ic">' + UI.ic(a.ic, 18) + '</span><div class="grow"><b>' + esc(a.label) + '</b><span>' + esc(a.username) + '</span><small>' + esc(a.ket) + '</small></div>' +
        (aktif ? '<span class="pill pill-green">Sedang dipakai</span>' : '<button class="btn btn-sm btn-outline" data-masuk="' + i + '">Masuk</button>') + '</div>';
    }).join('');
    var m = UI.buka(UI.headHtml('Mode Demo', 'Contoh aplikasi Syarifah Course') +
      '<div class="modal-body stack demo-panel">' +
        '<div class="info-box">' + UI.ic('info', 18) + '<span>Ini <b>versi demo</b>. Semua nama, nilai, dan tagihan adalah <b>data contoh</b>. Demo tidak terhubung ke Google Sheets, Drive, atau data asli. Perubahan Anda hanya tersimpan di browser ini.</span></div>' +
        '<div><p class="demo-sub">Akun demo • sandi <code>demo1234</code></p><div class="demo-list">' + baris + '</div></div>' +
        '<details class="demo-batas"><summary>Batasan versi demo</summary><ul>' +
          '<li>Data hanya ada di browser ini. Perangkat atau browser lain menampilkan data awal.</li>' +
          '<li>Import langsung dari Google Sheets tidak tersedia. Import CSV bisa dicoba.</li>' +
          '<li>Unggah materi maksimal 2 MB. Pratinjau tersedia untuk PDF dan gambar.</li>' +
          '<li>Jangan memasukkan data pribadi atau data siswa asli.</li></ul></details>' +
        '<p class="small muted">Data contoh dibuat ' + esc(tglIndo(info.seed)) + (info.ubah ? ' • sudah ada perubahan dari Anda' : '') + '.</p>' +
        (info.simpanOk ? '' : '<div class="warn-box">' + UI.ic('alert', 18) + '<span>Browser ini memblokir penyimpanan, jadi perubahan hilang saat halaman ditutup.</span></div>') +
        (info.galat ? '<div class="warn-box">' + UI.ic('alert', 18) + '<span>Data demo gagal disiapkan: ' + esc(info.galat) + '. Tekan Reset data demo.</span></div>' : '') +
      '</div><div class="modal-foot"><button class="btn btn-outline" data-reset style="color:var(--danger)">' + UI.ic('refresh', 18) + ' Reset data demo</button><button class="btn btn-primary" data-close>Tutup</button></div>',
      { label: 'Mode demo', focus: false });
    m.el.querySelectorAll('[data-masuk]').forEach(function (b) { b.addEventListener('click', function () { masukSebagai(akun[+b.dataset.masuk], b); }); });
    m.el.querySelector('[data-reset]').addEventListener('click', async function () {
      var ya = await UI.konfirmasi('Reset data demo?', 'Semua perubahan di browser ini dihapus dan data contoh dibuat ulang. Anda akan keluar dari akun demo.', { ok: 'Ya, reset', bahaya: true });
      if (!ya) return;
      m.tutup();
      await Mesin.reset();
      location.hash = ''; location.reload();
    });
  }
  function pasangPenanda() {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'demo-fab'; b.innerHTML = IKON + '<span>DEMO</span>';
    b.setAttribute('aria-label', 'Mode demo: akun demo dan reset data'); b.title = 'Mode demo: akun & reset data';
    b.addEventListener('click', bukaPanel);
    document.body.appendChild(b);
  }
  var judulEl = document.querySelector('title');
  var tandaiJudul = function () { if (!/ — Demo$/.test(document.title)) document.title = (document.title || 'Syarifah Course') + ' — Demo'; };
  if (judulEl) new MutationObserver(tandaiJudul).observe(judulEl, { childList: true, characterData: true, subtree: true });
  function mulai() {
    pasangPenanda();
    tandaiJudul();
    Mesin.siap.then(function () {
      tertunda.splice(0).forEach(function (x) { olah(x[0], x[1]); });
      document.querySelectorAll('[data-demo-src]').forEach(function (el) { var u = el.getAttribute('data-demo-src'); el.removeAttribute('data-demo-src'); olah(el, u); });
      document.querySelectorAll(SEL).forEach(function (el) { olah(el); });
      if (Info.disegarkan) setTimeout(function () { if (window.UI) UI.toast('Data demo diperbarui mengikuti tanggal hari ini.', 'info'); }, 900);
    });
    if (window.API && API.Cache) {                    // bersihkan cache demo saat keluar (kunci berawalan scdemo:)
      API.Cache.hapusSemua = function () { Simpan.hapusAwalan('scc:'); };
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mulai); else setTimeout(mulai, 0);
})();
