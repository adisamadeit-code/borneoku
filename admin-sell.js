// =========================================================
// MODUL JUALAN & BUKA TOKO ADMIN BORNEOKU (Tanpa Daftar Mitra)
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

  // 1. Login Kata Sandi (Bebas Rate Limit Email)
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

  // 2. Fitur Admin: Buat Toko Baru (Tanpa Daftar Mitra) + Tambah Produk/Jasa
  const adminSec = document.querySelector('#page-admin .sec');
  if (adminSec) {
    const adminTools = document.createElement('div');
    adminTools.innerHTML = `
      <div class="card" style="border:2px solid #ffd43b;background:#fffef6">
        <h2 style="margin-top:0;color:#006b45">🏪 Buat Toko Baru (Khusus Admin)</h2>
        <p class="desc">Buka toko baru langsung tanpa formulir pendaftaran mitra. Admin bebas memiliki lebih dari satu toko.</p>
        <form id="bkAdminStoreForm">
          <div class="formgroup"><label>Nama Toko Baru *</label><input id="bkNewStoreName" required placeholder="Contoh: ADISA Herbal / Borneo Craft"></div>
          <div class="formgroup"><label>Kategori Utama Toko *</label>
            <select id="bkNewStoreCat">
              <option>Makanan & Minuman</option><option>Fashion</option><option>Jasa</option>
              <option>Kesehatan & Herbal</option><option>Kerajinan Tangan</option><option>Rumah Tangga</option>
              <option>Kecantikan</option><option>Elektronik</option>
            </select>
          </div>
          <div class="formgroup"><label>Deskripsi Singkat Toko</label><textarea id="bkNewStoreDesc" placeholder="Jelaskan produk atau layanan unggulan toko ini..."></textarea></div>
          <button type="submit" class="yellow full" id="btnBkCreateStore">+ Aktifkan Toko Baru Sekarang</button>
        </form>
        <div id="bkAdminStoreList" style="margin-top:12px"></div>
      </div>

      <div class="card" style="border:2px solid #b7dec9">
        <h2 style="margin-top:0;color:#006b45">➕ Tambah Produk / Jasa ke Toko</h2>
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
      </div>
    `;
    adminSec.insertBefore(adminTools, adminSec.children[3]);

    // Muat & tampilkan semua toko di dropdown maupun daftar toko Admin
    async function refreshAdminStores() {
      const { data } = await sb.from('stores').select('*').order('created_at', { ascending: true });
      const sel = document.getElementById('bkStoreSel');
      const listBox = document.getElementById('bkAdminStoreList');
      if (data && data.length) {
        sel.innerHTML = data.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
        listBox.innerHTML = '<small style="font-weight:bold;color:#006b45">Daftar Toko Aktif (' + data.length + '):</small>' +
          data.map(s => `<div class="row" style="padding:7px 0"><div class="rowinfo"><strong>🏪 ${s.name}</strong><small>${s.category || 'Umum'}</small></div></div>`).join('');
      }
    }
    refreshAdminStores();

    // Proses Buat Toko Baru oleh Admin (Bisa berkali-kali tanpa batas)
    document.getElementById('bkAdminStoreForm').onsubmit = async (e) => {
      e.preventDefault();
      const btn = document.getElementById('btnBkCreateStore');
      btn.disabled = true; btn.textContent = 'Membuat toko...';
      try {
        const { data: { user } } = await sb.auth.getUser();
        if (!user) throw new Error('Silakan login sebagai Admin terlebih dahulu.');
        const name = document.getElementById('bkNewStoreName').value.trim();
        const category = document.getElementById('bkNewStoreCat').value;
        const description = document.getElementById('bkNewStoreDesc').value.trim();
        const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now().toString().slice(-4);

        const { error } = await sb.from('stores').insert([{
          owner_id: user.id, name, slug, category, description, status: 'active'
        }]);
        if (error) throw error;
        e.target.reset();
        showToast('✅ Toko "' + name + '" berhasil dibuka!');
        await refreshAdminStores();
      } catch (err) {
        showToast('Gagal membuat toko: ' + err.message);
      } finally {
        btn.disabled = false; btn.textContent = '+ Aktifkan Toko Baru Sekarang';
      }
    };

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

  // 3. Tarik Produk & Toko Asli dari Supabase ke Beranda
  async function syncLiveProducts() {
    const { data: storesData } = await sb.from('stores').select('*').eq('status', 'active').order('created_at', { ascending: true });
    const homeStoresBox = document.getElementById('homeStores');
    if (storesData && storesData.length && homeStoresBox) {
      homeStoresBox.innerHTML = storesData.map(s => `
        <div class="storetile">
          <div class="avatar">🏪</div>
          <strong style="display:block;font-size:13px">${s.name}</strong>
