module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method tidak diizinkan.' });
  }

  var gasUrl = process.env.GAS_WEB_APP_URL;
  var apiSecret = process.env.GAS_API_SECRET;

  if (!gasUrl || !apiSecret) {
    return res.status(500).json({
      error: 'Konfigurasi GAS_WEB_APP_URL atau GAS_API_SECRET belum diatur di Vercel.'
    });
  }

  try {
    var body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    var allowed = [
      'getMasterLokasi',
      'getDashboardPIDData',
      'submitPengamprahan',
      'getPengamprahanData',
      'cancelPengamprahan',
      'getHistoriByLokasi',
      'getAnalyticsData'
    ];

    if (allowed.indexOf(body.action) === -1) {
      return res.status(400).json({ error: 'Aksi API tidak dikenal.' });
    }

    var upstream = await fetch(gasUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: body.action,
        args: Array.isArray(body.args) ? body.args : [],
        secret: apiSecret
      }),
      redirect: 'follow'
    });

    var text = await upstream.text();
    var result;
    try {
      result = JSON.parse(text);
    } catch (parseError) {
      throw new Error('Respons Google Apps Script bukan JSON. Periksa URL deployment /exec dan akses Web App.');
    }

    if (!upstream.ok) {
      return res.status(502).json({ error: 'Google Apps Script merespons HTTP ' + upstream.status });
    }
    if (result.error) {
      return res.status(502).json({ error: result.error });
    }
    return res.status(200).json(result);
  } catch (error) {
    console.error('Amprah PID GAS proxy error:', error);
    return res.status(502).json({
      error: error.message || 'Gagal menghubungi Google Apps Script.'
    });
  }
};
