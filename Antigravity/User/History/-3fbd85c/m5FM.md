# Deploy ke Vercel - SKH Tamiang Layang Website

## ✅ Yang Sudah Siap
- ✅ Database PostgreSQL sudah dikonfigurasi dan di-seed
- ✅ Prisma schema sudah diupdate ke PostgreSQL
- ✅ Migrations sudah dibuat dan diapply
- ✅ Code sudah di-commit (tinggal push ke GitHub)

## 📝 Langkah Deploy

### 1. Push Code ke GitHub (Jika Belum)
```bash
# Jika push sebelumnya gagal, coba lagi:
git push origin main

# Jika minta username/password:
# - Username: username GitHub Anda
# - Password: gunakan Personal Access Token (bukan password biasa)
#   Buat token di: https://github.com/settings/tokens
```

### 2. Deploy via Vercel Dashboard (Recommended)

#### A. Login ke Vercel
1. Buka https://vercel.com
2. Klik **Sign Up** atau **Login**
3. Login dengan akun GitHub Anda

#### B. Import Project
1. Klik **"Add New..."** → **"Project"**
2. Pilih repository: **`skhtamianglayang/website`**
3. Klik **"Import"**

#### C. Configure Project
Vercel akan otomatis detect Next.js. Settings default sudah benar:
- **Framework Preset**: Next.js
- **Build Command**: `npm run build`
- **Output Directory**: `.next`
- **Install Command**: `npm install`

#### D. Environment Variables (PENTING!)
Tambahkan variabel ini di bagian **Environment Variables**:

```
DATABASE_URL=postgres://48fc269adf9612bb4da2a893c7216c9d52b3d94568aa4a526f97cf311d086dd3:sk_BkENF0a_RoemEIEPt9qnH@db.prisma.io:5432/postgres?sslmode=require
```

**Cara menambahkan:**
1. Scroll ke bagian "Environment Variables"
2. Klik "Add Environment Variable"
3. Key: `DATABASE_URL`
4. Value: (paste connection string di atas)
5. Pilih semua environments (Production, Preview, Development)
6. Klik "Add"

#### E. Deploy
1. Klik **"Deploy"**
2. Tunggu 3-5 menit sampai build selesai
3. Setelah selesai, Anda akan mendapat URL seperti: `website-xxx.vercel.app`
4. Klik URL untuk membuka website!

### 3. Deploy via Vercel CLI (Alternative)

```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy
cd /home/superbia/Website/this_idonknow
vercel

# Ikuti prompt:
# - Set up and deploy? Yes
# - Which scope? (pilih account Anda)
# - Link to existing project? No
# - Project name? website (atau nama lain)
# - Directory? ./ (tekan Enter)
# - Override settings? No

# Setelah deploy, set environment variables:
vercel env add DATABASE_URL
# Paste: postgres://48fc269adf9612bb4da2a893c7216c9d52b3d94568aa4a526f97cf311d086dd3:sk_BkENF0a_RoemEIEPt9qnH@db.prisma.io:5432/postgres?sslmode=require
# Pilih: Production, Preview, Development

# Deploy ulang untuk apply environment variables
vercel --prod
```

## 🔑 Login Credentials (Production)

Setelah deploy berhasil, gunakan akun ini untuk login:

**Admin:**
- Email: `admin@skh.sch.id`
- Password: `admin123`

**Kepala Sekolah:**
- Email: `kepsek@skh.sch.id`
- Password: `kepsek123`

**Guru (6 accounts):**
- Email: `budi@skh.sch.id`, `siti@skh.sch.id`, `andi@skh.sch.id`, `dewi@skh.sch.id`, `rudi@skh.sch.id`, `maya@skh.sch.id`
- Password (semua): `guru123`

## 📱 Custom Domain (Optional)

Setelah deploy berhasil, Anda bisa tambahkan custom domain:

1. Di Vercel Dashboard, buka project Anda
2. Klik tab **"Settings"** → **"Domains"**
3. Tambahkan domain Anda (contoh: `www.skhtamianglayang.sch.id`)
4. Ikuti instruksi untuk update DNS records

## 🛠️ Troubleshooting

**Build gagal:**
- Cek logs di Vercel Dashboard
- Pastikan semua dependencies terinstall
- Pastikan DATABASE_URL sudah diset

**Database error:**
- Verifikasi DATABASE_URL benar
- Cek koneksi ke PostgreSQL
- Pastikan migrations sudah diapply

**500 Error setelah deploy:**
- Cek Runtime Logs di Vercel
- Pastikan Prisma Client sudah di-generate (otomatis saat build)

## 📞 Support

Jika ada masalah saat deploy, hubungi:
- Vercel Support: https://vercel.com/support
- Prisma Discord: https://pris.ly/discord
