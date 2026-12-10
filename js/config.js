// Pengaturan frontend (tanpa rahasia)
window.APP_CONFIG = {
  // URL Web App Google Apps Script (berakhiran /exec)
  GAS_URL: 'https://script.google.com/macros/s/AKfycbxSRpcRczu_BawYjeMqdaZjRqshiiOptx2NWTdyDmkTmMLmDy_z1M_DFCv0Z5nO9VHd/exec',

  // Peta admin: Leaflet + citra satelit Esri World Imagery (tanpa API key, tanpa akun penagihan).
  // Penyedia lain bisa dipakai dengan mengganti tiga nilai di bawah.
  MAP_TILES: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  MAP_LABELS: 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
  MAP_ATTR: 'Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community'
};
