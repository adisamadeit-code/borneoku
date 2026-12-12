const BK_CFG = {
  wa: '6281241170658',
  bank: 'BANK BRI',
  rek: '1644 0100 2978 533',
  an: 'JUBAIDAH'
};

function initBorneoAdmin() {
  const sb = window.supabaseClient;
  if (!sb) return;

  const accSec = document.querySelector('#page-account .sec');
  if (accSec && !document.getElementById('bkQuickAdminBtn')) {
    const quickBox = document.createElement('div');
    quickBox.id = 'bkQuickAdminBtn';
    quickBox.className = 'card';
    quickBox.style.border = '2px solid #006b45';
    quickBox.style.background = '#f1f8ed';
    quickBox.innerHTML = `
      <div class="row" style="padding:0">
        <div class="avatar">🏪</div>
        <div class="rowinfo">
          <strong>Kelola Toko & Produk Admin</strong>
          <small>Buka toko baru & unggah produk langsung.</small>
        </div>
        <button class="btn" onclick="navigate('admin')">Buka Toko</button>
      </div>
    `;
    accSec.insertBefore(quickBox, accSec.children[2]);
  }

  const loginForm = document.querySelector('#page-login form');
  if (loginForm && !document.getElementById('bkPassBox')) {
    const passBox = document.createElement('div');
    passBox.id = 'bkPassBox';
    passBox.innerHTML = `
      <div class="formgroup" style="margin-top:10px">
        <label>Kata Sandi (Password) *</label>
        <input id="bkPassInput" type="password" placeholder="Masukkan kata sandi">
      </div>
      <button type="button" class="btn full" id="btnBkPassLogin">Masuk dengan Kata Sandi</button>
      <button type="button" class="outline full" id="btnBkPassReg">Buat Akun Baru (Pakai Password)</button>
      <hr style="margin:14px 0;border:0;border-top:1px solid #e5ebe7">
    `;
    loginForm.insertBefore(passBox, loginForm.firstChild);

    document.getElementById('btnBkPassLogin').onclick = async () => {
      const email = document.getElementById('loginEmail').value.trim();
      const password = document.getElementById('bkPassInput').value;
      if (!email || !password) return showToast('Isi email dan kata sandi.');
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
      navigate('admin');
    };
  }

  const adminSec = document.querySelector('#page-admin .sec');
  if (adminSec && !document.getElementById('bkAdminTools')) {
    const tools = document.createElement('div');
    tools.id = 'bkAdminTools';
    tools.innerHTML = `
      <div class="card" style="border:2px solid #ffd43b;background:#fffef6;margin-top:12px">
        <h2 style="margin-top:0;color:#006b45">🏪 Buat Toko Baru (Khusus Admin)</h2>
        <p class="desc">Buka toko baru langsung tanpa daftar mitra. Bisa buat lebih dari 1 toko.</p>
        <form id="bkAdminStoreForm">
          <div class="formgroup"><label>Nama Toko Baru *</label><input id="bkNewStoreName" required placeholder="Contoh: ADISA Herbal / Borneo Craft"></div>
          <div class="formgroup"><label>Kategori Utama *</label>
            <select id="bkNewStoreCat">
              <option>Makanan & Minuman</option><option>Fashion</option><option>Jasa</option>
              <option>Kesehatan & Herbal</option><option>Kerajinan Tangan</option><option>Rumah Tangga</option>
            </select>
          </div>
          <div class="formgroup"><label>Deskripsi Toko</label><textarea id="bkNewStoreDesc" placeholder="Deskripsi singkat toko..."></textarea></div>
          <button type="submit" class="yellow full" id="btnBkCreateStore">+ Aktifkan Toko Baru</button>
        </form>
        <div id="bkAdminStoreList" style="margin-top:10px"></div>
      </div>

      <div class="card" style="border:2px solid #006b45">
        <h2 style="margin-top:0;color:#006b45">➕ Tambah Produk / Jasa ke Toko</h2>
        <form id="bkAdminProdForm">
          <div class="formgroup"><label>Pilih Toko *</label><select id="bkStoreSel" required></select></div>
          <div class="formgroup"><label>Jenis *</label>
            <select id="bkTypeSel"><option value="physical">Barang Fisik</option><option value="service">Layanan Jasa</option></select>
          </div>
          <div class="formgroup"><label>Nama Produk / Jasa *</label><input id="bkProdName" required placeholder="Contoh: Jamu Kunyit / Jasa Jahit"></div>
          <div class="formgroup"><label>Kategori *</label>
            <select id="bkProdCat">
              <option>Makanan & Minuman</option><option>Fashion</option><option>Jasa</option>
              <option>Kesehatan & Herbal</option><option>Kerajinan Tangan</option><option>Rumah Tangga</option>
            </select>
          </div>
          <div class="formgroup"><label>Harga (Rp) *</label><input id="bkProdPrice" type="number" min="100" required placeholder="15000"></div>
          <div class="formgroup"><label>Stok *</label><input id="bkProdStock" type="number" min="1" value="20" required></div>
          <div class="formgroup"><label>Foto Produk (Opsional)</label><input id="bkProdImg" type="file" accept="image/*"></div>
          <div class="formgroup"><label>Deskripsi</label><textarea id="bkProdDesc"></textarea></div>
          <button type="submit" class="btn full" id="btnBkSaveProd">Simpan & Tayangkan Produk</button>
        </form>
        <div id="bkRealProdList" style="margin-top:14px"></div>
      </div>
    `;
    adminSec.insertBefore(tools, adminSec.children[2]);

    async function refreshStores() {
      const { data } = await sb.from('stores').select('*').order('created_at', { ascending: true });
      const sel = document.getElementById('bkStoreSel');
      const box = document.getElementById('bkAdminStoreList');
      if (data && data.length) {
        sel.innerHTML = data.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
        box.innerHTML = '<small><strong>Toko Aktif (' + data.length + '):</strong> ' + data.map(s => s.name).join(', ') + '</small>';
      }
    }
    refreshStores();

    document.getElementById('bkAdminStoreForm').onsubmit = async (e) => {
      e.preventDefault();
      const btn = document.getElementById('btnBkCreateStore');
      btn.disabled = true; btn.textContent = 'Membuat...';
      try {
        const { data: { user } } = await sb.auth.getUser();
        if (!user) throw new Error('Silakan masuk dengan Kata Sandi dulu di menu Akun.');
        const name = document.getElementById('bkNewStoreName').value.trim();
        const category = document.getElementById('bkNewStoreCat').value;
        const description = document.getElementById('bkNewStoreDesc').value.trim();
        const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now().toString().slice(-4);
        const { error } = await sb.from('stores').insert([{ owner_id: user.id, name, slug, category, description, status: 'active' }]);
        if (error) throw error;
        e.target.reset();
        showToast('✅ Toko baru aktif!');
        await refreshStores();
      } catch (err) {
        showToast('Gagal: ' + err.message);
      } finally {
        btn.disabled = false; btn.textContent = '+ Aktifkan Toko Baru';
      }
    };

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

        const { error } = await sb.from('products').insert([{ store_id, name, category, price, stock, description, product_type, image_url, status: 'active' }]);
        if (error) throw error;
        e.target.reset();
        showToast('✅ Produk tayang di Beranda!');
        syncLiveProducts();
      } catch (err) {
        showToast('Gagal simpan: ' + err.message);
      } finally {
        btn.disabled = false; btn.textContent = 'Simpan & Tayangkan Produk';
      }
    };
  }

  async function syncLiveProducts() {
    const { data } = await sb.from('products').select('*, stores(name)').order('created_at', { ascending: false });
    if (!data || !data.length) return;
    const homeBox = document.getElementById('homeProducts');
    const adminList = document.getElementById('bkRealProdList');
    const waHost = ['https://', 'wa.me/'].join('');
    const cards = data.map(p => {
      const img = p.image_url ? `<img src="${p.image_url}" style="width:100%;height:100%;object-fit:cover">` : (p.product_type === 'service' ? '✂️' : '🛍️');
