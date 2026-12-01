/* Dùng chung cho trang xem (index.html) và bộ gửi thông báo (canh-bao.js) */
(function (g) {
  'use strict';
  /* Các điểm dọc 2 tuyến của tàu, xếp theo chiều đi. Tọa độ ngoài khơi gần cảng để có số liệu sóng. */
  var DIEM = [
    {id:'qng', ten:'Quảng Ngãi',    lat:15.45, lon:109.00},
    {id:'qnh', ten:'Quy Nhơn',      lat:13.75, lon:109.35},
    {id:'nt',  ten:'Nha Trang',     lat:12.20, lon:109.35},
    {id:'pt',  ten:'Phan Thiết',    lat:10.85, lon:108.45},
    {id:'vt',  ten:'Vũng Tàu',      lat:10.25, lon:107.10},
    {id:'da',  ten:'Cửa Định An',   lat:9.45,  lon:106.55}
  ];
  var TUYEN = [
    {id:'hcm', ten:'TP HCM',  diem:['qng','qnh','nt','pt','vt']},
    {id:'ct',  ten:'Cần Thơ', diem:['qng','qnh','nt','pt','vt','da']}
  ];
  var CAP = [1,6,12,20,29,39,50,62,75,89,103,118];
  var HUONG = ['Bắc','Đông Bắc','Đông','Đông Nam','Nam','Tây Nam','Tây','Tây Bắc'];
  var MUC_TEN = ['Êm','Biển động','Biển động mạnh'];

  function capGio(k) { if (k == null) return null; var c = 0; while (c < CAP.length && k >= CAP[c]) c++; return c; }
  function tenHuong(d) { return d == null ? '' : HUONG[Math.round(d / 45) % 8]; }
  /* 0 êm · 1 biển động (gió cấp 6, giật cấp 8, sóng 2 m) · 2 động mạnh (gió cấp 8, giật cấp 10, sóng 3,5 m) */
  function mucGio(gio, giat, song) {
    /* sóng xét theo số đã làm tròn 1 chữ số, khớp với số hiện trên trang (2,0 m là biển động) */
    var c = capGio(gio) || 0, g2 = capGio(giat) || 0, s = song == null ? 0 : Math.round(song * 10) / 10;
    if (c >= 8 || g2 >= 10 || s >= 3.5) return 2;
    if (c >= 6 || g2 >= 8 || s >= 2) return 1;
    return 0;
  }
  function so(x, n) { return x == null ? '–' : x.toFixed(n).replace('.', ','); }
  function tuyen(id) {
    var t = TUYEN.filter(function (x) { return x.id === id; })[0] || TUYEN[0];
    return t.diem.map(function (d) { return DIEM.filter(function (p) { return p.id === d; })[0]; });
  }
  function duongDan() {
    var la = DIEM.map(function (p) { return p.lat; }).join(',');
    var lo = DIEM.map(function (p) { return p.lon; }).join(',');
    var chung = 'latitude=' + la + '&longitude=' + lo + '&timezone=Asia%2FBangkok&forecast_days=7';
    return {
      gio: 'https://api.open-meteo.com/v1/forecast?' + chung + '&models=ecmwf_ifs&hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m,precipitation',
      /* sóng theo ECMWF WAM, đúng mô hình sóng Windy hiển thị */
      song: 'https://marine-api.open-meteo.com/v1/marine?' + chung + '&models=ecmwf_wam&hourly=wave_height,wave_direction,wave_period'
    };
  }
  /* Gộp 2 kết quả Open-Meteo thành {gio:[giờ], diem:{id:{gio,huong,giat,mua,song}}} */
  function gop(kqGio, kqSong) {
    var a = [].concat(kqGio), b = [].concat(kqSong);
    var dl = {gio: a[0].hourly.time, diem: {}};
    DIEM.forEach(function (p, i) {
      var f = a[i].hourly, m = b[i] ? b[i].hourly : null, viTri = {};
      if (m) m.time.forEach(function (t, j) { viTri[t] = j; });
      dl.diem[p.id] = {
        gio: f.wind_speed_10m, huong: f.wind_direction_10m, giat: f.wind_gusts_10m, mua: f.precipitation,
        song: f.time.map(function (t) { var j = viTri[t]; return (m && j != null) ? m.wave_height[j] : null; })
      };
    });
    return dl;
  }
  /* Tóm tắt một điểm trong một ngày (yyyy-mm-dd), bỏ các giờ trước "tuGio" */
  function tomTat(dl, id, ngay, tuGio) {
    var d = dl.diem[id], kq = {song:null, gio:null, giat:null, mua:0, muc:0, huong:null};
    dl.gio.forEach(function (t, i) {
      if (t.slice(0, 10) !== ngay || (tuGio && t < tuGio)) return;
      if (d.song[i] != null && (kq.song == null || d.song[i] > kq.song)) kq.song = d.song[i];
      if (d.gio[i] != null && (kq.gio == null || d.gio[i] > kq.gio)) { kq.gio = d.gio[i]; kq.huong = d.huong[i]; }
      if (d.giat[i] != null && (kq.giat == null || d.giat[i] > kq.giat)) kq.giat = d.giat[i];
      kq.mua += d.mua[i] || 0;
      kq.muc = Math.max(kq.muc, mucGio(d.gio[i], d.giat[i], d.song[i]));
    });
    return kq;
  }

  var C = {DIEM:DIEM, TUYEN:TUYEN, MUC_TEN:MUC_TEN, capGio:capGio, tenHuong:tenHuong, mucGio:mucGio, so:so, tuyen:tuyen, duongDan:duongDan, gop:gop, tomTat:tomTat};
  if (typeof module !== 'undefined' && module.exports) module.exports = C; else g.CHUNG = C;
})(this);
