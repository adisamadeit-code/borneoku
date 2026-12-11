// =========================================================
// MODUL JUALAN ADMIN BORNEOKU (ADISA Fresh Mart & Borneo Studio)
// =========================================================
const BK_CFG = {
  wa: '6281241170658',
  bank: 'BANK BRI',
  rek: '1644 0100 2978 533',
  an: 'JUBAIDAH'
};

window.addEventListener('DOMContentLoaded', () => {
  const sb = window.supabaseClient;
  if (!sb) return;

  // 1. Tambahkan Login Password di Halaman Masuk (Bebas Rate Limit Email)
  const loginForm = document.querySelector('#page-login form');
  if (loginForm) {
    const passBox = document.createElement('div');
    passBox.innerHTML = `
      <div class="formgroup" style="margin-top:10px">
        <label>Kata Sandi (Password Admin / Akun) *</label>
        <input id="bkPassInput" type="password" placeholder="Masukkan kata sandi">
      </div>
      <button type="button" class="btn full" id="btnBkPassLogin">Masuk dengan Kata Sandi</button>
      <button type="button" class="outline full" id="btnBkPassReg">Daftar Akun Baru (Pakai Password)</button>
      <hr style="margin:14px 0;border:0;border-top:1px solid #e5ebe7">
    `;
    loginForm.insertBefore(passBox, loginForm.firstChild);

    document.getElementById('btnBkPassLogin').onclick = async () => {
      const email = document.getElementById('loginEmail').value.trim();
      const password = document.getElementById('bkPassInput').value;
      if (!email || !password) return showToast('Isi email dan kata sandi dulu.');
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) return showToast('Gagal masuk: ' + error.message);
      showToast('Berhasil masuk!');
      navigate('admin');
    };

    document.getElementById('btnBkPassReg').onclick = async () => {
      const email = document.getElementById('loginEmail').value.trim();
      const password = document.getElementById('bkPassInput').value;
      if (!email || password.length < 6) return showToast('Password minimal 6 karakter.');
      const { error } = await sb.auth.signUp({ email, password });
      if (error) return showToast('Gagal daftar: ' + error.message);
      showToast('Akun terdaftar & masuk!');
      navigate('account');
    };
  }

  // 2. Tambahkan Form Tambah Produk/Jasa di Halaman Panel Admin
  const adminSec = document.querySelector('#page-admin .sec');
  if (adminSec) {
    const prodCard = document.createElement('div');
    prodCard.className = 'card';
    prodCard.style.border = '2px solid #b7dec9';
    prodCard.innerHTML = `
      <h2 style="margin-top:0;color:#006b45">➕ Tambah Produk / Jasa Toko Admin</h2>
      <form id="bkAdminProdForm">
        <div class="formgroup"><label>Pilih Toko *</label><select id="bkStoreSel" required></select></div>
        <div class="formgroup"><label>Jenis Item *</label>
          <select id="bkTypeSel"><option value="physical">Barang Fisik</option><option value="service">Layanan Jasa</option></select>
        </div>
        <div class="formgroup"><label>Nama Produk / Jasa *</label><input id="bkProdName" required placeholder="Contoh: Jamu Kunyit Asam / Jasa Jahit"></div>
        <div class="formgroup"><label>Kategori *</label>
          <select id="bkProdCat">
            <option>Makanan & Minuman</option><option>Fashion</option><option>Jasa</option>
            <option>Kesehatan & Herbal</option><option>Kerajinan Tangan</option><option>Rumah Tangga</option>
          </select>
        </div>
        <div class="formgroup"><label>Harga (Rp) *</label><input id="bkProdPrice" type="number" min="100" required placeholder="15000"></div>
        <div class="formgroup"><label>Stok *</label><input id="bkProdStock" type="number" min="1" value="20" required></div>
        <div class="formgroup"><label>Foto Produk (Opsional)</label><input id="bkProdImg" type="file" accept="image/*"></div>
        <div class="formgroup"><label>Deskripsi</label><textarea id="bkProdDesc" placeholder="Detail produk atau jasa..."></textarea></div>
        <button type="submit" class="btn full" id="btnBkSaveProd">Simpan & Tayangkan ke Beranda</button>
      </form>
      <div id="bkRealProdList" style="margin-top:14px"></div>
    `;
    adminSec.insertBefore(prodCard, adminSec.children[3]);

    // Muat daftar toko Admin ke dropdown
    sb.from('stores').select('id, name').then(({ data }) => {
      const sel = document.getElementById('bkStoreSel');
      if (data && data.length) sel.innerHTML = data.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
    });

    // Proses simpan produk baru
    document.getElementById('bkAdminProdForm').onsubmit = async (e) => {
      e.preventDefault();
      const btn = document.getElementById('btnBkSaveProd');
      btn.disabled = true; btn.textContent = 'Menyimpan...';
      try {
        const store_id = document.getElementById('bkStoreSel').value;
        const name = document.getElementById('bkProdName').value.trim();
        const category = document.getElementById('bkProdCat').value;
        const price = Number(document.getElementById('bkProdPrice').value);
        const stock = Number(document.getElementById('bkProdStock').value);
        const product_type = document.getElementById('bkTypeSel').value;
        const description = document.getElementById('bkProdDesc').value.trim();
        const file = document.getElementById('bkProdImg').files[0];
        let image_url = null;

        if (file) {
          const path = `${store_id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.]/g, '')}`;
          const { error: upErr } = await sb.storage.from('product-images').upload(path, file);
          if (!upErr) image_url = sb.storage.from('product-images').getPublicUrl(path).data.publicUrl;
        }

        const { error } = await sb.from('products').insert([{
          store_id, name, category, price, stock, description, product_type, image_url, status: 'active'
        }]);
        if (error) throw error;
        e.target.reset();
        showToast('✅ Produk tayang di Beranda!');
        syncLiveProducts();
      } catch (err) {
        showToast('Gagal simpan: ' + err.message);
      } finally {
        btn.disabled = false; btn.textContent = 'Simpan & Tayangkan ke Beranda';
      }
    };
  }

  // 3. Tarik Produk Asli dari Supabase & Tampilkan di Beranda
  async function syncLiveProducts() {
    const { data } = await sb.from('products').select('*, stores(name)').order('created_at', { ascending: false });
    if (!data || !data.length) return;

    const homeBox = document.getElementById('homeProducts');
    const adminList = document.getElementById('bkRealProdList');

    const cardsHTML = data.map(p => {
      const imgTag = p.image_url
        ? `<img src="${p.image_url}" style="width:100%;height:100%;object-fit:cover">`
        : (p.product_type === 'service' ? '✂️' : '🛍️');
      const waMsg = encodeURIComponent(`Halo Admin BORNEOKU, saya mau pesan:\n*${p.name}* (${rupiah(p.price)})\nToko: ${p.stores?.name || 'BORNEOKU'}\n\nTransfer ke ${BK_CFG.bank} ${BK_CFG.rek} a.n. ${BK_CFG.an}`);
      return `<div class="prod">
        <div class="photo" style="display:grid;place-items:center;overflow:hidden">${imgTag}</div>
        <div class="pinfo">
          <div class="pname">${p.name}</div>
          <div class="price">${rupiah(p.price)}</div>
          <div class="meta">🏪 ${p.stores?.name || 'Official'} · Stok ${p.stock}</div>
          <a href="https://wa.me/${BK_CFG.wa}text=${waMsg}" target="_blank" class="cartbtn" style="display:block;text-align:center;text-decoration:none;margin-top:6px">Pesan via WA</a>
        </div>
      </div>`;
    }).join('');

    if (homeBox) homeBox.innerHTML = cardsHTML + homeBox.innerHTML;
    if (adminList) {
      adminList.innerHTML = '<h3>Produk Aktif Anda (' + data.length + ')</h3>' + data.map(p => `
        <div class="row">
          <div class="rowinfo"><strong>${p.name}</strong><small>${p.stores?.name || ''} · ${rupiah(p.price)}</small></div>
          <button class="outline" style="color:#e53935" onclick="bkDelProd('${p.id}')">Hapus</button>
        </div>
      `).join('');
    }
  }

  window.bkDelProd = async (id) => {
    if (!confirm('Hapus produk ini?')) return;
    await sb.from('products').delete().eq('id', id);
    showToast('Produk dihapus.');
    location.reload();
  };

  syncLiveProducts();
});
