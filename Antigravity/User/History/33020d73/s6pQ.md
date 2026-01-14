# Vercel Blob Storage Integration

Migrate image upload functionality from local filesystem storage to Vercel Blob storage for production deployment. This enables persistent file storage on Vercel's serverless platform.

## User Review Required

> [!IMPORTANT]
> The provided `BLOB_READ_WRITE_TOKEN` will be added to `.env.local` for local development. You must also add this as an environment variable in your Vercel Dashboard for production deployment.

> [!NOTE]
> Existing images stored in `/public/uploads` will not be automatically migrated. These will need to be re-uploaded through the admin interface if needed.

## Proposed Changes

### Environment Configuration

#### [NEW] [.env.local](file:///home/superbia/Website/this_idonknow/.env.local)
- Add `BLOB_READ_WRITE_TOKEN` with the provided token
- This file is for local development only

#### [MODIFY] [.gitignore](file:///home/superbia/Website/this_idonknow/.gitignore)
- Ensure `.env.local` is excluded from git to protect sensitive tokens

---

### Dependencies

#### [MODIFY] [package.json](file:///home/superbia/Website/this_idonknow/package.json)
- Add `@vercel/blob` package to dependencies

---

### Upload API

#### [MODIFY] [route.ts](file:///home/superbia/Website/this_idonknow/app/api/upload/route.ts)
- Replace filesystem operations with Vercel Blob `put()` method
- Update to return Blob URL instead of local path
- Remove filesystem dependencies (`fs/promises`, `path`)
- Add proper error handling for Blob operations

## Verification Plan

### Automated Tests
No existing automated tests found for upload functionality.

### Manual Verification
1. **Install dependencies**
   ```bash
   cd /home/superbia/Website/this_idonknow
   npm install
   ```

2. **Start development server**
   ```bash
   npm run dev
   ```

3. **Test image upload in admin panel**
   - Navigate to `http://localhost:3000/admin/berita`
   - Login as admin
   - Click "Tambah Berita" button
   - Upload a test image using the image upload component
   - Verify the image preview appears
   - Verify the returned URL starts with Vercel Blob domain (e.g., `https://...blob.vercel-storage.com/...`)
   
4. **Test image persistence**
   - Save the news article with the uploaded image
   - View the news on the public-facing page
   - Verify the image loads correctly from the Blob URL

5. **Test other upload areas**
   - Gallery upload: `/admin/galeri`
   - Teacher profile: `/admin/guru-profil`
   - Principal info: `/admin/kepala-sekolah`
   - Teacher products: `/teacher/products`
