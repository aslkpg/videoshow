// Pengaturan frontend (tanpa rahasia)
window.APP_CONFIG = {
  // URL Web App Google Apps Script (berakhiran /exec)
  GAS_URL: 'https://script.google.com/macros/s/AKfycbxSRpcRczu_BawYjeMqdaZjRqshiiOptx2NWTdyDmkTmMLmDy_z1M_DFCv0Z5nO9VHd/exec',

  // Relay untuk video yang dicentang "Butuh VPN". Isi dengan alamat Worker relay Anda (https, tanpa garis miring di akhir).
  // Boleh lebih dari satu: sistem memakai yang merespons paling cepat dan otomatis berpindah bila ada yang mati.
  // Kosongkan jika tidak memakai fitur ini. Cara membuatnya: lihat README bagian "Relay (VPN otomatis)".
  PROXY_NODES: [
		'https://api.allorigins.win/raw'
    // 'https://relay-1.nama-akun.workers.dev',
    // 'https://relay-2.nama-akun.workers.dev'
  ]
};
